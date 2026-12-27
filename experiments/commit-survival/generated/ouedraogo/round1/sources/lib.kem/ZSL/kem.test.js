/**
 * kem.test.js
 *
 * Comprehensive Mocha test suite for the RSA‑KEM implementation in
 * node‑forge (lib/kem.js). The tests cover:
 *   • RSA KEM encrypt / decrypt round‑trip
 *   • Correct handling of key length and encapsulation size
 *   • KDF1 and KDF2 generation (including custom digestLength)
 *   • Generation of keys of arbitrary length (non‑multiple of digest size)
 *
 * Run with: mocha kem.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const kem = require('node-forge/lib/kem'); // attaches to forge.kem as well

// Helper to create a small RSA key pair (fast for tests)
function generateKeyPair(bits = 512) {
  return new Promise((resolve, reject) => {
    forge.pki.rsa.generateKeyPair({bits, e: 0x10001}, (err, keypair) => {
      if (err) reject(err);
      else resolve(keypair);
    });
  });
}

// Helper to convert a binary string to a hex string (useful for debugging)
function binToHex(str) {
  return forge.util.bytesToHex(str);
}

/**
 * Test suite
 */
describe('node-forge lib/kem RSA‑KEM implementation', function () {
  // Use a relatively small key for speed; security is not a concern for unit tests
  let keypair;
  const keyLengthBytes = 32; // 256‑bit symmetric key

  // Use SHA‑256 as the underlying hash for KDFs
  const md = forge.md.sha256.create();

  before(async function () {
    this.timeout(5000); // key generation can take a moment
    keypair = await generateKeyPair();
  });

  describe('KDF1 (counter start = 0)', function () {
    it('should generate a key of the exact requested length', function () {
      const kdf1 = new forge.kem.kdf1(md); // default digestLength = md.digestLength (32)
      const secret = kdf1.generate('testX', 45); // 45 bytes, not a multiple of 32
      assert.strictEqual(secret.length, 45, 'generated key length must match request');
    });

    it('should respect a custom digestLength smaller than the hash output', function () {
      const shortDigest = 16; // use only first 16 bytes of SHA‑256 output
      const kdf1 = new forge.kem.kdf1(md, shortDigest);
      const secret = kdf1.generate('abc', 40);
      // 40 / 16 = 2.5 → ceil = 3 iterations, each yields 16 bytes → 48 bytes truncated to 40
      assert.strictEqual(secret.length, 40);
    });

    it('should be deterministic for the same input', function () {
      const kdf1 = new forge.kem.kdf1(md);
      const a = kdf1.generate('sameX', 24);
      const b = kdf1.generate('sameX', 24);
      assert.strictEqual(a, b, 'KDF1 must be deterministic');
    });
  });

  describe('KDF2 (counter start = 1)', function () {
    it('should produce a different output than KDF1 for the same input', function () {
      const kdf1 = new forge.kem.kdf1(md);
      const kdf2 = new forge.kem.kdf2(md);
      const input = 'identicalX';
      const out1 = kdf1.generate(input, 32);
      const out2 = kdf2.generate(input, 32);
      assert.notStrictEqual(out1, out2, 'KDF2 must differ from KDF1 due to counter offset');
    });
  });

  describe('RSA‑KEM encrypt / decrypt round‑trip', function () {
    let kdf;
    let rsaKem;

    before(function () {
      // Use KDF1 with SHA‑256 for the round‑trip tests
      kdf = new forge.kem.kdf1(md);
      rsaKem = forge.kem.rsa.create(kdf);
    });

    it('encrypt should return a ciphertext (encapsulation) and a key of correct length', function () {
      const result = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      assert.ok(result.encapsulation, 'encapsulation must be present');
      assert.ok(result.key, 'derived key must be present');
      assert.strictEqual(result.key.length, keyLengthBytes,
        `derived key must be ${keyLengthBytes} bytes`);
    });

    it('decrypt should recover the same key that encrypt generated', function () {
      const {encapsulation, key: encKey} = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      const decKey = rsaKem.decrypt(keypair.privateKey, encapsulation, keyLengthBytes);
      assert.strictEqual(decKey, encKey,
        'decrypt must produce the identical secret key as encrypt');
    });

    it('encapsulation length must equal the RSA modulus size in bytes', function () {
      const {encapsulation} = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      const modulusByteLength = Math.ceil(keypair.publicKey.n.bitLength() / 8);
      assert.strictEqual(encapsulation.length, modulusByteLength,
        'encapsulation should be exactly the size of the RSA modulus');
    });

    it('the random secret r used internally must be in the range (1, n)', async function () {
      // We cannot directly read r, but we can decrypt the encapsulation to obtain it.
      const {encapsulation} = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      const r = keypair.privateKey.decrypt(encapsulation, 'NONE'); // binary string
      // Convert to BigInteger for range checks
      const rBig = new forge.jsbn.BigInteger(forge.util.bytesToHex(r), 16);
      assert(rBig.compareTo(forge.jsbn.BigInteger.ONE) > 0,
        'r must be greater than 1');
      assert(rBig.compareTo(keypair.publicKey###Test START##
/**
 * kem.test.js
 *
 * Comprehensive Mocha test suite for the RSA‑KEM implementation in
 * node‑forge (lib/kem.js). The tests cover:
 *   • RSA KEM encrypt / decrypt round‑trip
 *   • Correct handling of key length and encapsulation size
 *   • KDF1 and KDF2 generation (including custom digestLength)
 *   • Generation of keys of arbitrary length (non‑multiple of digest size)
 *
 * Run with: mocha kem.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const kem = require('node-forge/lib/kem'); // attaches to forge.kem as well

// Helper to create a small RSA key pair (fast for tests)
function generateKeyPair(bits = 512) {
  return new Promise((resolve, reject) => {
    forge.pki.rsa.generateKeyPair({bits, e: 0x10001}, (err, keypair) => {
      if (err) reject(err);
      else resolve(keypair);
    });
  });
}

// Helper to convert a binary string to a hex string (useful for debugging)
function binToHex(str) {
  return forge.util.bytesToHex(str);
}

/**
 * Test suite
 */
describe('node-forge lib/kem RSA‑KEM implementation', function () {
  // Use a relatively small key for speed; security is not a concern for unit tests
  let keypair;
  const keyLengthBytes = 32; // 256‑bit symmetric key

  // Use SHA‑256 as the underlying hash for KDFs
  const md = forge.md.sha256.create();

  before(async function () {
    this.timeout(5000); // key generation can take a moment
    keypair = await generateKeyPair();
  });

  describe('KDF1 (counter start = 0)', function () {
    it('should generate a key of the exact requested length', function () {
      const kdf1 = new forge.kem.kdf1(md); // default digestLength = md.digestLength (32)
      const secret = kdf1.generate('testX', 45); // 45 bytes, not a multiple of 32
      assert.strictEqual(secret.length, 45, 'generated key length must match request');
    });

    it('should respect a custom digestLength smaller than the hash output', function () {
      const shortDigest = 16; // use only first 16 bytes of SHA‑256 output
      const kdf1 = new forge.kem.kdf1(md, shortDigest);
      const secret = kdf1.generate('abc', 40);
      // 40 / 16 = 2.5 → ceil = 3 iterations, each yields 16 bytes → 48 bytes truncated to 40
      assert.strictEqual(secret.length, 40);
    });

    it('should be deterministic for the same input', function () {
      const kdf1 = new forge.kem.kdf1(md);
      const a = kdf1.generate('sameX', 24);
      const b = kdf1.generate('sameX', 24);
      assert.strictEqual(a, b, 'KDF1 must be deterministic');
    });
  });

  describe('KDF2 (counter start = 1)', function () {
    it('should produce a different output than KDF1 for the same input', function () {
      const kdf1 = new forge.kem.kdf1(md);
      const kdf2 = new forge.kem.kdf2(md);
      const input = 'identicalX';
      const out1 = kdf1.generate(input, 32);
      const out2 = kdf2.generate(input, 32);
      assert.notStrictEqual(out1, out2, 'KDF2 must differ from KDF1 due to counter offset');
    });
  });

  describe('RSA‑KEM encrypt / decrypt round‑trip', function () {
    let kdf;
    let rsaKem;

    before(function () {
      // Use KDF1 with SHA‑256 for the round‑trip tests
      kdf = new forge.kem.kdf1(md);
      rsaKem = forge.kem.rsa.create(kdf);
    });

    it('encrypt should return a ciphertext (encapsulation) and a key of correct length', function () {
      const result = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      assert.ok(result.encapsulation, 'encapsulation must be present');
      assert.ok(result.key, 'derived key must be present');
      assert.strictEqual(result.key.length, keyLengthBytes,
        `derived key must be ${keyLengthBytes} bytes`);
    });

    it('decrypt should recover the same key that encrypt generated', function () {
      const {encapsulation, key: encKey} = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      const decKey = rsaKem.decrypt(keypair.privateKey, encapsulation, keyLengthBytes);
      assert.strictEqual(decKey, encKey,
        'decrypt must produce the identical secret key as encrypt');
    });

    it('encapsulation length must equal the RSA modulus size in bytes', function () {
      const {encapsulation} = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      const modulusByteLength = Math.ceil(keypair.publicKey.n.bitLength() / 8);
      assert.strictEqual(encapsulation.length, modulusByteLength,
        'encapsulation should be exactly the size of the RSA modulus');
    });

    it('the random secret r used internally must be in the range (1, n)', async function () {
      // We cannot directly read r, but we can decrypt the encapsulation to obtain it.
      const {encapsulation} = rsaKem.encrypt(keypair.publicKey, keyLengthBytes);
      const r = keypair.privateKey.decrypt(encapsulation, 'NONE'); // binary string
      // Convert to BigInteger for range checks
      const rBig = new forge.jsbn.BigInteger(forge.util.bytesToHex(r), 16);
      assert(rBig.compareTo(forge.jsbn.BigInteger.ONE) > 0,
        'r must be greater than 1');
      assert(rBig.compareTo(keypair.publicKey.n) < 0,
        'r must be less than the modulus n');
    });
  });

  describe('Integration: RSA‑KEM with KDF2 and custom digest length', function () {
    it('should correctly round‑trip using KDF2 with a truncated digest', function () {
      const shortDigest = 8; // only first 8 bytes of SHA‑256
      const kdf2 = new forge.kem.kdf2(md, shortDigest);
      const rsaKem2 = forge.kem.rsa.create(kdf2);
      const {encapsulation, key} = rsaKem2.encrypt(keypair.publicKey, 20);
      const recovered = rsaKem2.decrypt(keypair.privateKey, encapsulation, 20);
      assert.strictEqual(key, recovered, 'KDF2 round‑trip must match');
    });
  });
});
