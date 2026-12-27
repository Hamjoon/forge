**  
/**
 * Mocha test suite for the RSA‑KEM implementation in node‑forge (lib/kem.js)
 *
 * The tests cover:
 *   1. Exported API surface
 *   2. Basic correct behaviour of RSA‑KEM (encrypt / decrypt)
 *   3. Deterministic behaviour with a custom PRNG
 *   4. Edge‑case handling for key lengths, empty inputs, and KDF counters
 *   5. Validation of KDF1 and KDF2 output sizes and truncation logic
 *
 * Run with:  mocha kem.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const kem = require('node-forge/lib/kem'); // module.exports = forge.kem

// -----------------------------------------------------------------------------
// Helper utilities
// -----------------------------------------------------------------------------
/**
 * Simple deterministic pseudo‑random generator that returns the same
 * byte pattern for every request.  Useful for making RSA‑KEM output
 * reproducible in tests.
 */
function deterministicPrng(byteValue = 0x01) {
  return {
    getBytesSync: function (len) {
      return String.fromCharCode(...new Array(len).fill(byteValue));
    },
  };
}

/**
 * Convert a binary string to a hex string (for easier debugging).
 */
function bin2hex(str) {
  return forge.util.bytesToHex(str);
}

// -----------------------------------------------------------------------------
// 1. Exported functions & signatures
// -----------------------------------------------------------------------------
describe('kem module export surface', function () {
  it('should expose rsa.create, kdf1 and kdf2', function () {
    // The `kem` object is the same object that node‑forge attaches to
    // `forge.kem`.  Verify the three public members exist and are functions.
    assert.ok(kem.rsa, 'kem.rsa must exist');
    assert.strictEqual(typeof kem.rsa.create, 'function');

    assert.strictEqual(typeof kem.kdf1, 'function');
    assert.strictEqual(typeof kem.kdf2, 'function');
  });
});

// -----------------------------------------------------------------------------
// 2. Basic RSA‑KEM workflow (encrypt → decrypt)
// -----------------------------------------------------------------------------
describe('RSA‑KEM basic workflow', function () {
  let keypair;
  const keyLength = 32; // 32‑byte symmetric key

  before(function (done) {
    // Small key for speed in unit tests – 512 bits is sufficient.
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  it('should encrypt and decrypt yielding the same secret key', function () {
    // Create a KDF1 instance that uses SHA‑256
    const md = forge.md.sha256.create();
    const kdf = new kem.kdf1(md); // digestLength defaults to md.digestLength (32)

    const rsaKem = kem.rsa.create(kdf);
    const enc = rsaKem.encrypt(keypair.publicKey, keyLength);

    // Verify the returned object shape
    assert.ok(enc.encapsulation, 'encapsulation must be present');
    assert.ok(enc.key, 'key must be present');
    assert.strictEqual(enc.key.length, keyLength, 'generated key length must match');

    // Decrypt and compare
    const decryptedKey = rsaKem.decrypt(keypair.privateKey, enc.encapsulation, keyLength);
    assert.strictEqual(bin2hex(decryptedKey), bin2hex(enc.key), 'decrypted key must equal original key');
  });

  it('should produce different encapsulations on successive encrypt calls', function () {
    const md = forge.md.sha256.create();
    const kdf = new kem.kdf1(md);
    const rsaKem = kem.rsa.create(kdf);

    const first = rsaKem.encrypt(keypair.publicKey, keyLength);
    const second = rsaKem.encrypt(keypair.publicKey, keyLength);

    // Encapsulations are random, they should not be byte‑identical
    assert.notStrictEqual(bin2hex(first.encapsulation), bin2hex(second.encapsulation));
    // Keys are also expected to differ because they are derived from different r
    assert.notStrictEqual(bin2hex(first.key), bin2hex(second.key));
  });

  it('should work with a deterministic PRNG (reproducible output)', function () {
    const md = forge.md.sha256.create();
    const kdf = new kem.kdf1(md);
    const prng = deterministicPrng(0xAB); // every byte = 0xAB
    const rsaKem = kem.rsa.create(kdf, { prng });

    const result = rsaKem.encrypt(keypair.publicKey, keyLength);

    // Run the same operation again – because the PRNG is deterministic we
    // expect the same encapsulation and key.
    const rsaKem2 = kem.rsa.create(kdf, { prng });
    const repeat = rsaKem2.encrypt(keypair.publicKey, keyLength);

    assert.strictEqual(bin2hex(result.encapsulation), bin2hex(repeat.encapsulation));
    assert.strictEqual(bin2hex(result.key), bin2hex(repeat.key));
  });
});

// -----------------------------------------------------------------------------
// 3. Edge‑case & error handling tests
// -----------------------------------------------------------------------------
describe('RSA‑KEM edge cases', function () {
  let keypair;
  before(function (done) {
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  it('should return an empty key when keyLength = 0', function () {
    const md = forge.md.sha256.create();
    const kdf = new kem.kdf1(md);
    const rsaKem = kem.rsa.create(kdf);
    const enc = rsaKem.encrypt(keypair.publicKey, 0);
    assert.strictEqual(enc.key.length, 0, 'key length 0 should give empty string');

    const decKey = rsaKem.decrypt(keypair.privateKey, enc.encapsulation, 0);
    assert.strictEqual(decKey.length, 0, 'decrypted empty key must also be empty');
  });

  it('should throw when publicKey is missing or malformed', function () {
    const md = forge.md.sha256.create();
    const kdf = new kem.kdf1(md);
    const rsaKem = kem.rsa.create(kdf);
    assert.throws(() => rsaKem.encrypt(null, 16), /Cannot read property/);
    assert.throws(() => rsaKem.encrypt({ n: null }, 16), /Cannot read property/);
  });

  it('should throw when privateKey is missing or malformed during decrypt', function () {
    const md = forge.md.sha256.create();
    const kdf = new kem.kdf1(md);
    const rsaKem = kem.rsa.create(kdf);
    const enc = rsaKem.encrypt(keypair.publicKey, 16);
    assert.throws(() => rsaKem.decrypt(null, enc.encapsulation, 16), /Cannot read property/);
    assert.throws(() => rsaKem.decrypt({ decrypt: null }, enc.encapsulation, 16), /is not a function/);
  });
});

// -----------------------------------------------------------------------------
// 4. KDF1 & KDF2 specific behaviour
// -----------------------------------------------------------------------------
describe('KDF1 and KDF2 implementations', function () {
  const md = forge.md.sha1.create(); // SHA‑1 digest length = 20 bytes (simple to reason about)

  it('KDF1 generate should produce correct length and truncate excess bytes', function () {
    const kdf1 = new kem.kdf1(md); // counterStart = 0
    const x = 'test-data';

    // Request a length that is not a multiple of digestLength (e.g., 45 bytes)
    const length = 45;
    const key = kdf1.generate(x, length);
    assert.strictEqual(key.length, length, 'generated key must have requested length');

    // Verify that the first 20 bytes equal SHA‑1(x||I2OSP(0,4))
    const c0 = new forge.util.ByteBuffer();
    c0.putInt32(0);
    md.start();
    md.update(x + c0.getBytes());
    const expectedFirstBlock = md.digest().getBytes(20);
    assert.strictEqual(key.slice(0, 20), expectedFirstBlock);
  });

  it('KDF2 generate should start counter at 1 and produce correct output', function () {
    const kdf2 = new kem.kdf2(md); // counterStart = 1
    const x = 'another-test';

    const length = 30; // will need two hash blocks (20+20) and then truncate
    const key = kdf2.generate(x, length);
    assert.strictEqual(key.length, length);

    // Compute expected first block (counter = 1)
    const c1 = new forge.util.ByteBuffer();
    c1.putInt32(1);
    md.start();
    md.update(x + c1.getBytes());
    const block1 = md.digest().getBytes(20);

    // Compute expected second block (counter = 2)
    const c2 = new forge.util.ByteBuffer();
    c2.putInt32(2);
    md.start();
    md.update(x + c2.getBytes());
    const block2 = md.digest().getBytes(20);

    const expected = (block1 + block2).slice(0, length);
    assert.strictEqual(key, expected);
  });

  it('KDF should honour a custom digestLength smaller than the hash output', function () {
    // SHA‑256 digest length = 32, we request only 16 bytes per block
    const md256 = forge.md.sha256.create();
    const digestLen = 16;
    const kdf = new kem.kdf1(md256, digestLen);
    const x = 'abc';
    const length = 40; // needs 3 blocks (ceil(40/16)=3)

    const key = kdf.generate(x, length);
    assert.strictEqual(key.length, length);

    // Manually compute the three blocks, each truncated to 16 bytes.
    const blocks = [];
    for (let i = 0; i < 3; ++i) {
      const c = new forge.util.ByteBuffer();
      c.putInt32(i); // counterStart = 0 for KDF1
      md256.start();
      md256.update(x + c.getBytes());
      blocks.push(md256.digest().getBytes(digestLen));
    }
    const expected = blocks.join('').slice(0, length);
    assert.strictEqual(key, expected);
  });

  it('KDF generate should handle empty input x', function () {
    const kdf = new kem.kdf1(md);
    const key = kdf.generate('', 10);
    assert.strictEqual(key.length, 10);
    // No exception means the implementation correctly processes empty strings.
  });
});
**
