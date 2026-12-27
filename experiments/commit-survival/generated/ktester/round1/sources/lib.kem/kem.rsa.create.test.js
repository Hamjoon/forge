const assert = require('assert');
const forge = require('node-forge');

/* -------------------------------------------------------------------------
 * Helper utilities for the mock tests
 * ------------------------------------------------------------------------- */

/**
 * Convert a hex string (e.g. "00ff") to a binary string.
 * @param {string} hex
 * @returns {string}
 */
function hexToBytes(hex) {
  // Ensure even length
  if (hex.length % 2 !== 0) {
    hex = '0' + hex;
  }
  let result = '';
  for (let i = 0; i < hex.length; i += 2) {
    result += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  }
  return result;
}

/**
 * Create a mock public key.
 * @param {number} bitLength – the bit length of the modulus.
 * @param {function(string):string} encryptFn – function that receives the
 *   data to be “encrypted” and returns a string.
 * @returns {{n: {bitLength: function():number}, encrypt: function(string):string}}
 */
function makeMockPublicKey(bitLength, encryptFn) {
  return {
    n: {
      bitLength: function () {
        return bitLength;
      }
    },
    encrypt: encryptFn
  };
}

/**
 * Create a mock private key.
 * @param {function(string):string} decryptFn – function that receives the
 *   encapsulation and returns the decrypted random value.
 * @returns {{decrypt: function(string):string}}
 */
function makeMockPrivateKey(decryptFn) {
  return {
    decrypt: decryptFn
  };
}

/**
 * Create a mock KDF.
 * @param {function(string, number):string} generateFn – function that receives
 *   the random value and the desired key length, returning the derived key.
 * @returns {{generate: function(string, number):string}}
 */
function makeMockKdf(generateFn) {
  return {
    generate: generateFn
  };
}

/**
 * Create a mock PRNG that returns predefined byte strings.
 * If the requested size is larger than the provided string, the result is
 * left‑padded with zero bytes (as the real implementation does).
 * @param {Array<string>} buffers – array of binary strings to return in order.
 * @returns {{getBytesSync: function(number):string}}
 */
function makeMockPrng(buffers) {
  const queue = buffers.slice(); // copy
  return {
    getBytesSync: function (size) {
      let data = queue.length ? queue.shift() : '';
      // Pad on the left with zeros if needed.
      if (data.length < size) {
        data = '\x00'.repeat(size - data.length) + data;
      } else if (data.length > size) {
        data = data.slice(0, size);
      }
      return data;
    }
  };
}

/* -------------------------------------------------------------------------
 * Test suite for forge.kem.rsa.create
 * ------------------------------------------------------------------------- */
describe('kem.rsa.create', function () {
  let publicKey, privateKey, kem, kdf;

  // -------------------------------------------------------------------------
  // Suite setup – generate a small RSA key pair and a KDF instance that will
  // be reused by the individual tests.
  // -------------------------------------------------------------------------
  before(function () {
    // Generate a 512‑bit RSA key pair (fast for unit tests)
    const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    publicKey = keypair.publicKey;
    privateKey = keypair.privateKey;

    // Use KDF1 with SHA‑256 as the hash function
    const md = forge.md.sha256.create();
    kdf = new forge.kem.kdf1(md);
  });

  // -------------------------------------------------------------------------
  // Create a fresh KEM object before each test so that state cannot leak.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    kem = forge.kem.rsa.create(kdf);
    assert.ok(kem, 'kem object should be created');
    assert.equal(typeof kem.encrypt, 'function', 'kem.encrypt must be a function');
    assert.equal(typeof kem.decrypt, 'function', 'kem.decrypt must be a function');
  });

  // -------------------------------------------------------------------------
  // No per‑test cleanup required for this module.
  // -------------------------------------------------------------------------
  afterEach(function () {});

  // -------------------------------------------------------------------------
  // No global teardown required.
  // -------------------------------------------------------------------------
  after(function () {});

  // -------------------------------------------------------------------------
  // Test that encrypt returns an encapsulation whose length matches the RSA
  // modulus size and that the derived key has the requested length.
  // -------------------------------------------------------------------------
  it('encrypt should return encapsulation and key of expected sizes', function () {
    const keyLength = 32; // 32‑byte secret key
    const result = kem.encrypt(publicKey, keyLength);

    // The encapsulation is the RSA encryption of a random value; its length
    // must equal the byte length of the modulus.
    const modulusByteLength = Math.ceil(publicKey.n.bitLength() / 8);
    assert.strictEqual(
      result.encapsulation.length,
      modulusByteLength,
      'encapsulation length should equal modulus byte length'
    );

    // The derived secret key must be exactly `keyLength` bytes.
    assert.strictEqual(
      result.key.length,
      keyLength,
      'derived key length should match requested length'
    );
  });

  // -------------------------------------------------------------------------
  // Test that decrypt reproduces the same secret key that encrypt generated.
  // -------------------------------------------------------------------------
  it('decrypt should recover the same key produced by encrypt', function () {
    const keyLength = 48; // arbitrary length > digest size to exercise the loop
    const {encapsulation, key: encKey} = kem.encrypt(publicKey, keyLength);

    const decKey = kem.decrypt(privateKey, encapsulation, keyLength);
    assert.strictEqual(decKey, encKey, 'decrypted key must equal the encrypted key');
  });

  // -------------------------------------------------------------------------
  // Verify that a custom PRNG can be supplied via the options argument.
  // The stub returns a deterministic byte sequence that is guaranteed to be
  // > 1 after the modulo operation.
  // -------------------------------------------------------------------------
  it('should honour a custom PRNG supplied via options', function () {
    // Simple deterministic PRNG – returns a repeating pattern of 0xFF bytes.
    const deterministicPrng = {
      // Return `size` bytes of 0xFF.
      getBytesSync: function (size) {
        return String.fromCharCode(0xFF).repeat(size);
      }
    };

    // Create a new KEM instance that uses the custom PRNG.
    const kemWithPrng = forge.kem.rsa.create(kdf, {prng: deterministicPrng});
    const keyLength = 16;
    const {encapsulation, key} = kemWithPrng.encrypt(publicKey, keyLength);

    // Decrypt with the same private key – the result must match the key from encrypt.
    const recovered = kemWithPrng.decrypt(privateKey, encapsulation, keyLength);
    assert.strictEqual(recovered, key, 'key derived with custom PRNG must be recoverable');
  });

  it('case 1 – 24‑bit modulus, r = 0x02', function () {
    const mockPublicKey = makeMockPublicKey(24, data => 'ENC_' + data);
    const mockKdf = makeMockKdf((r, len) => 'KEY_' + r + len);
    // byteLength = ceil(24/8) = 3 → we need three bytes that encode 0x02
    const mockPrng = makeMockPrng([hexToBytes('000002')]);

    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    const result = kemInst.encrypt(mockPublicKey, 4);
    assert.strictEqual(result.encapsulation, 'ENC_' + '\x02');
    assert.strictEqual(result.key, 'KEY_' + '\x02' + '4');
  });

  it('case 2 – 16‑bit modulus, r = 0x00FF', function () {
    const mockPublicKey = makeMockPublicKey(16, data => 'E' + data);
    const mockKdf = makeMockKdf((r, len) => 'K' + r + len);
    // byteLength = 2 → bytes for 0x00FF
    const mockPrng = makeMockPrng([hexToBytes('00ff')]);

    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    const result = kemInst.encrypt(mockPublicKey, 2);
    assert.strictEqual(result.encapsulation, 'E' + '\xFF');
    assert.strictEqual(result.key, 'K' + '\xFF' + '2');
  });

  it('r = 0x01 with 24‑bit modulus (byteLength = 3)', function () {
    const mockPublicKey = makeMockPublicKey(24, data => 'ENC_' + data);
    const mockKdf = makeMockKdf((r, len) => 'K' + r + len);
    // Need three bytes where only the last is 0x01 → 0x000001
    const mockPrng = makeMockPrng([hexToBytes('000001')]);

    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    const result = kemInst.encrypt(mockPublicKey, 3);
    // Expected padded r = 0x00 0x00 0x01
    const expectedR = '\x00\x00\x01';
    assert.strictEqual(result.encapsulation, 'ENC_' + expectedR);
    assert.strictEqual(result.key, 'K' + expectedR + '3');
  });

  it('first r = 0x01 (rejected), second r = 0x02 (accepted)', function () {
    const mockPublicKey = makeMockPublicKey(16, data => 'E' + data);
    const mockKdf = makeMockKdf((r, len) => 'K' + r + len);
    // byteLength = 2 → first call returns 0x0001, second returns 0x0002
    const mockPrng = makeMockPrng([hexToBytes('0001'), hexToBytes('0002')]);

    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    const result = kemInst.encrypt(mockPublicKey, 2);
    const expectedR = '\x02';
    assert.strictEqual(result.encapsulation, 'E' + expectedR);
    assert.strictEqual(result.key, 'K' + expectedR + '2');
  });

  it('should derive key from decrypted random (non‑empty)', function () {
    const mockPrivateKey = makeMockPrivateKey(() => '\xAA');
    const mockKdf = makeMockKdf((r, len) => 'D' + r + len);
    const kemInst = forge.kem.rsa.create(mockKdf);
    const result = kemInst.decrypt(mockPrivateKey, 'anyCipher', 5);
    assert.strictEqual(result, 'D' + '\xAA' + '5');
  });

  it('edge case with zero keyLength', function () {
    const mockPrivateKey = makeMockPrivateKey(() => '');
    const mockKdf = makeMockKdf(() => '');
    const kemInst = forge.kem.rsa.create(mockKdf);
    const result = kemInst.decrypt(mockPrivateKey, 'emptyCipher', 0);
    assert.strictEqual(result, '');
  });

  it('uses forge.random when no PRNG supplied', function () {
    // Save original random implementation
    const originalRandom = forge.random.getBytesSync;
    // Stub forge.random to always return 0x03 (single byte)
    forge.random.getBytesSync = size => String.fromCharCode(0x03).repeat(size);

    const mockPublicKey = makeMockPublicKey(8, data => 'E' + data);
    const mockKdf = makeMockKdf((r, len) => 'K' + r + len);
    const kemInst = forge.kem.rsa.create(mockKdf); // no options
    const result = kemInst.encrypt(mockPublicKey, 2);
    assert.strictEqual(result.encapsulation, 'E' + '\x03');
    assert.strictEqual(result.key, 'K' + '\x03' + '2');

    // Restore original random
    forge.random.getBytesSync = originalRandom;
  });

  it('still encrypts and calls kdf.generate, which returns empty string', function () {
    const mockPublicKey = makeMockPublicKey(16, data => 'E' + data);
    const mockKdf = makeMockKdf(() => '');
    const mockPrng = makeMockPrng([hexToBytes('0002')]); // r = 0x02
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    const result = kemInst.encrypt(mockPublicKey, 0);
    assert.strictEqual(result.encapsulation, 'E' + '\x02');
    assert.strictEqual(result.key, '');
  });

  it('throws TypeError when encrypt is not a function', function () {
    const mockPublicKey = { n: makeMockPublicKey(16, () => {}).n }; // no encrypt
    const mockKdf = makeMockKdf(() => '');
    const mockPrng = makeMockPrng([hexToBytes('0002')]);
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    assert.throws(() => kemInst.encrypt(mockPublicKey, 2), /publicKey\.encrypt is not a function/);
  });

  it('9‑bit modulus → byteLength 2, r = 0x01 padded with one zero', function () {
    const mockPublicKey = makeMockPublicKey(9, data => 'E' + data);
    const mockKdf = makeMockKdf((r, len) => 'K' + r + len);
    const mockPrng = makeMockPrng([hexToBytes('01')]); // size will be 2, we need to pad to 2 bytes
    // Our mockPrng returns only 1 byte; encrypt will request 2 bytes, so the helper pads with zeros.
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    const result = kemInst.encrypt(mockPublicKey, 3);
    // Expected padded r = 0x00 0x01
    const expectedR = '\x00\x01';
    assert.strictEqual(result.encapsulation, 'E' + expectedR);
    assert.strictEqual(result.key, 'K' + expectedR + '3');
  });

  it('throws TypeError when accessing publicKey.n.bitLength', function () {
    const mockPublicKey = { encrypt: data => 'E' + data }; // no n
    const mockKdf = makeMockKdf(() => '');
    const mockPrng = makeMockPrng([hexToBytes('0002')]);
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    assert.throws(() => kemInst.encrypt(mockPublicKey, 2), /Cannot read property 'bitLength' of undefined/);
  });

  it('throws TypeError when bitLength is not a function', function () {
    const mockPublicKey = { n: {}, encrypt: data => 'E' + data };
    const mockKdf = makeMockKdf(() => '');
    const mockPrng = makeMockPrng([hexToBytes('0002')]);
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    assert.throws(() => kemInst.encrypt(mockPublicKey, 2), /publicKey\.n\.bitLength is not a function/);
  });

  it('throws TypeError when prng.getBytesSync is not a function', function () {
    const mockPublicKey = makeMockPublicKey(16, data => 'E' + data);
    const mockKdf = makeMockKdf(() => '');
    const mockPrng = {}; // no getBytesSync
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    assert.throws(() => kemInst.encrypt(mockPublicKey, 2), /prng\.getBytesSync is not a function/);
  });

  it('throws TypeError when kdf.generate is not a function', function () {
    const mockPublicKey = makeMockPublicKey(16, data => 'E' + data);
    const mockKdf = {}; // no generate
    const mockPrng = makeMockPrng([hexToBytes('0002')]);
    const kemInst = forge.kem.rsa.create(mockKdf, { prng: mockPrng });
    assert.throws(() => kemInst.encrypt(mockPublicKey, 2), /kdf\.generate is not a function/);
  });

  it('throws TypeError when privateKey.decrypt is not a function', function () {
    const mockPrivateKey = {}; // no decrypt
    const mockKdf = makeMockKdf(() => '');
    const kemInst = forge.kem.rsa.create(mockKdf);
    assert.throws(() => kemInst.decrypt(mockPrivateKey, 'anyCipher', 4), /privateKey\.decrypt is not a function/);
  });

  it('propagates the error from privateKey.decrypt', function () {
    const mockPrivateKey = makeMockPrivateKey(() => { throw new Error('decrypt failure'); });
    const mockKdf = makeMockKdf(() => '');
    const kemInst = forge.kem.rsa.create(mockKdf);
    assert.throws(() => kemInst.decrypt(mockPrivateKey, 'anyCipher', 4), /decrypt failure/);
  });

  it('propagates the error from kdf.generate', function () {
    const mockPrivateKey = makeMockPrivateKey(() => '\xAA');
    const mockKdf = makeMockKdf(() => { throw new Error('kdf error'); });
    const kemInst = forge.kem.rsa.create(mockKdf);
    assert.throws(() => kemInst.decrypt(mockPrivateKey, 'anyCipher', 5), /kdf error/);
  });
});
