/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const kem = require('node-forge/lib/kem'); // registers kem on the forge object and returns it

/**
 * Helper that reproduces the KDF algorithm used internally.
 *
 * @param {Object} mdCreate – a function that returns a fresh hash object (e.g. forge.md.sha256.create)
 * @param {string} x – input byte string
 * @param {number} length – desired key length in bytes
 * @param {number} counterStart – 0 for KDF1, 1 for KDF2
 * @param {number} digestLength – number of hash bytes to use per iteration
 * @returns {string} – derived key (binary‑encoded string)
 */
function computeKdf(mdCreate, x, length, counterStart, digestLength) {
  let key = '';
  const k = Math.ceil(length / digestLength) + counterStart;
  for (let i = counterStart; i < k; ++i) {
    // I2OSP(i,4) – 4‑byte big‑endian integer
    const c = String.fromCharCode(
      (i >>> 24) & 0xff,
      (i >>> 16) & 0xff,
      (i >>> 8) & 0xff,
      i & 0xff
    );

    const md = mdCreate();
    md.start();
    md.update(x + c);
    const hash = md.digest().getBytes(digestLength);
    key += hash;
  }
  // truncate to exact length
  return key.slice(0, length);
}

/* -------------------------------------------------------------------------- *
 *  KDF1 / KDF2 tests
 * -------------------------------------------------------------------------- */
describe('KDF implementations', function () {
  const sha256 = forge.md.sha256.create();

  it('KDF1 generates the correct key (default digest length)', function () {
    const kdf1 = new forge.kem.kdf1(sha256);
    const x = 'test‑input';
    const keyLength = 64; // two SHA‑256 digests
    const derived = kdf1.generate(x, keyLength);
    const expected = computeKdf(() => forge.md.sha256.create(), x, keyLength, 0, sha256.digestLength);
    assert.strictEqual(derived, expected);
    assert.strictEqual(derived.length, keyLength);
  });

  it('KDF2 generates the correct key (default digest length, counter starts at 1)', function () {
    const kdf2 = new forge.kem.kdf2(sha256);
    const x = 'another‑input';
    const keyLength = 48; // 2 * 32 = 64 > 48 → will be truncated
    const derived = kdf2.generate(x, keyLength);
    const expected = computeKdf(() => forge.md.sha256.create(), x, keyLength, 1, sha256.digestLength);
    assert.strictEqual(derived, expected);
    assert.strictEqual(derived.length, keyLength);
  });

  it('KDF1 respects a custom digestLength (shorter than the hash output)', function () {
    const shortDigest = 16; // use only first 16 bytes of SHA‑256
    const kdf1 = new forge.kem.kdf1(sha256, shortDigest);
    const x = 'short‑digest';
    const keyLength = 40; // needs 3 iterations (3*16 = 48 > 40)
    const derived = kdf1.generate(x, keyLength);
    const expected = computeKdf(() => forge.md.sha256.create(), x, keyLength, 0, shortDigest);
    assert.strictEqual(derived, expected);
    assert.strictEqual(derived.length, keyLength);
  });

  it('KDF2 respects a custom digestLength (full hash)', function () {
    const fullDigest = sha256.digestLength; // 32
    const kdf2 = new forge.kem.kdf2(sha256, fullDigest);
    const x = 'full‑digest';
    const keyLength = 32; // exactly one iteration
    const derived = kdf2.generate(x, keyLength);
    const expected = computeKdf(() => forge.md.sha256.create(), x, keyLength, 1, fullDigest);
    assert.strictEqual(derived, expected);
    assert.strictEqual(derived.length, keyLength);
  });

  it('KDF generate returns an empty string when length is 0', function () {
    const kdf1 = new forge.kem.kdf1(sha256);
    const result = kdf1.generate('anything', 0);
    assert.strictEqual(result, '');
  });
});

/* -------------------------------------------------------------------------- *
 *  RSA‑KEM tests
 * -------------------------------------------------------------------------- */
describe('RSA‑KEM (RSA key encapsulation mechanism)', function () {
  // RSA key pair – small size for test speed (512 bits). In real life you would
  // use at least 2048 bits.
  let keypair;

  // Generate the RSA key pair once before the suite runs.
  before(function (done) {
    this.timeout(5000); // key generation can be a little slow
    forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  it('encrypt/decrypt round‑trip yields the same secret key (KDF1, SHA‑256)', function () {
    const kdf = new forge.kem.kdf1(forge.md.sha256.create());
    const rsaKem = forge.kem.rsa.create(kdf);

    const keyLength = 32; // 256‑bit secret
    const {encapsulation, key} = rsaKem.encrypt(keypair.publicKey, keyLength);
    // encapsulation must be a binary string whose length equals the modulus size in bytes
    const modulusByteLen = Math.ceil(keypair.publicKey.n.bitLength() / 8);
    assert.strictEqual(encapsulation.length, modulusByteLen);
    assert.strictEqual(key.length, keyLength);

    const recoveredKey = rsaKem.decrypt(keypair.privateKey, encapsulation, keyLength);
    assert.strictEqual(recoveredKey, key);
  });

  it('different KDFs produce different derived keys for the same encapsulation', function () {
    const kdf1 = new forge.kem.kdf1(forge.md.sha256.create());
    const kdf2 = new forge.kem.kdf2(forge.md.sha256.create());

    const kem1 = forge.kem.rsa.create(kdf1);
    const kem2 = forge.kem.rsa.create(kdf2);

    const keyLength = 24;

    // Use the same RSA key pair; each call to encrypt generates its own random r,
    // so we perform encrypt once and then decrypt with both KDFs.
    const {encapsulation, key: keyFromKdf1} = kem1.encrypt(keypair.publicKey, keyLength);
    const keyFromKdf2 = kem2.decrypt(keypair.privateKey, encapsulation, keyLength);

    assert.notStrictEqual(keyFromKdf1, keyFromKdf2);
    assert.strictEqual(keyFromKdf1.length, keyLength);
    assert.strictEqual(keyFromKdf2.length, keyLength);
  });

  it('encrypt respects a custom PRNG (deterministic output)', function () {
    // Deterministic PRNG that returns a predictable byte sequence.
    const deterministicBytes = Buffer.from('a1b2c3d4e5f60718293a4b5c6d7e8f90', 'hex');
    let callCount = 0;
    const customPrng = {
      getBytesSync: function (len) {
        // Cycle through the deterministic buffer if more bytes are requested.
        const needed = deterministicBytes.slice(0, len);
        callCount += 1;
        // For simplicity we repeat the same slice; the loop inside encrypt will
        // repeat until the generated integer is > 1, which will happen immediately.
        return needed.toString('binary');
      }
    };

    const kdf = new forge.kem.kdf1(forge.md.sha256.create());
    const rsaKem = forge.kem.rsa.create(kdf, {prng: customPrng});

    const keyLength = 16;
    const {encapsulation, key} = rsaKem.encrypt(keypair.publicKey, keyLength);

    // Decrypt using the same KDF – the result must match the key from encrypt.
    const recovered = rsaKem.decrypt(keypair.privateKey, encapsulation, keyLength);
    assert.strictEqual(recovered, key);
    // Ensure our custom PRNG was actually called.
    assert.ok(callCount > 0, 'custom PRNG should have been used');
  });

  it('decrypt throws when given malformed encapsulation (invalid ciphertext)', function () {
    const kdf = new forge.kem.kdf1(forge.md.sha256.create());
    const rsaKem = forge.kem.rsa.create(kdf);
    const malformed = 'invalid‑ciphertext'; // not the correct length

    assert.throws(() => {
      rsaKem.decrypt(keypair.privateKey, malformed, 16);
    }, /error|invalid|decrypt|ciphertext/i);
  });
});
