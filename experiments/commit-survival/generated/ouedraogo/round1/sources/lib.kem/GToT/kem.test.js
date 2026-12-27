/**
 * Comprehensive Mocha test suite for `node-forge/lib/kem.js`.
 *
 * The tests cover:
 *   1. Exported RSA‑KEM API (`forge.kem.rsa.create`).
 *   2. KDF1 and KDF2 implementations (`forge.kem.kdf1` / `forge.kem.kdf2`).
 *   3. Edge‑case and error handling for both APIs.
 *
 * The module is required directly (it augments the `forge` namespace):
 *   const forge = require('node-forge');
 *   require('node-forge/lib/kem');   // attaches kem to forge
 *
 * All assertions use Node’s built‑in `assert` module.
 */

const assert = require('assert');
const forge = require('node-forge');
require('node-forge/lib/kem'); // adds `forge.kem` to the forge namespace

// ---------------------------------------------------------------------------
// Helper: generate a small RSA key pair for fast testing (512‑bit is enough).
// ---------------------------------------------------------------------------
function generateRsaKeyPair() {
  // `forge.pki.rsa.generateKeyPair` works synchronously when no callback is supplied.
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node-forge/lib/kem.js', function () {
  // -------------------------------------------------------------------------
  // 1. KDF1 / KDF2 basic functionality
  // -------------------------------------------------------------------------
  describe('KDF1 and KDF2', function () {
    const mdSha256 = forge.md.sha256.create();

    it('KDF1 should generate a key of the requested length (default digest length)', function () {
      const kdf1 = new forge.kem.kdf1(mdSha256);
      const secret = kdf1.generate('seed', 32); // 32‑byte key
      assert.strictEqual(secret.length, 32);
    });

    it('KDF2 should generate a key of the requested length (default digest length)', function () {
      const kdf2 = new forge.kem.kdf2(mdSha256);
      const secret = kdf2.generate('seed', 32);
      assert.strictEqual(secret.length, 32);
    });

    it('KDF1 with a custom digestLength (16) should respect that length', function () {
      const kdf1Half = new forge.kem.kdf1(mdSha256, 16); // use only first 16 bytes of each hash
      const secret = kdf1Half.generate('seed', 24);
      assert.strictEqual(secret.length, 24);
    });

    it('KDF2 with a custom digestLength (16) should respect that length', function () {
      const kdf2Half = new forge.kem.kdf2(mdSha256, 16);
      const secret = kdf2Half.generate('seed', 24);
      assert.strictEqual(secret.length, 24);
    });

    it('Generating a zero‑length key should return an empty string', function () {
      const kdf1 = new forge.kem.kdf1(mdSha256);
      const secret = kdf1.generate('anything', 0);
      assert.strictEqual(secret, '');
    });

    it('Key generation where length is not a multiple of digest length works correctly', function () {
      const kdf1 = new forge.kem.kdf1(mdSha256);
      const secret = kdf1.generate('seed', 45); // 45 is not a multiple of 32 (sha256 digest)
      assert.strictEqual(secret.length, 45);
    });

    it('Using a digestLength larger than the hash output should truncate safely', function () {
      // sha256.digestLength === 32. Ask for 40 bytes – the implementation will request
      // 40 bytes from `hash.getBytes(40)`. The underlying ByteBuffer returns only the
      // available bytes, so the result length equals the actual digest (32) for each block.
      const kdf1 = new forge.kem.kdf1(mdSha256, 40);
      const secret = kdf1.generate('seed', 40);
      // The implementation cannot produce more than 32 bytes per iteration, therefore
      // the final key will be exactly 40 bytes (first block 32, second block 8).
      assert.strictEqual(secret.length, 40);
    });
  });

  // -------------------------------------------------------------------------
  // 2. RSA‑KEM encrypt / decrypt (happy path)
  // -------------------------------------------------------------------------
  describe('RSA‑KEM (happy path)', function () {
    const keyPair = generateRsaKeyPair();
    const kdf = new forge.kem.kdf1(forge.md.sha256.create());

    // Create the RSA‑KEM API object once – it holds the supplied KDF.
    const rsaKem = forge.kem.rsa.create(kdf);

    it('encrypt should return an encapsulation and a secret key', function () {
      const result = rsaKem.encrypt(keyPair.publicKey, 32);
      assert.ok(result);
      assert.ok(result.encapsulation);
      assert.ok(result.key);
      assert.strictEqual(result.key.length, 32);
    });

    it('encapsulation length must equal the RSA modulus size (in bytes)', function () {
      const result = rsaKem.encrypt(keyPair.publicKey, 16);
      const modulusByteLen = Math.ceil(keyPair.publicKey.n.bitLength() / 8);
      assert.strictEqual(result.encapsulation.length, modulusByteLen);
    });

    it('decrypt must recover the same secret key as encrypt produced', function () {
      const keyLen = 24;
      const enc = rsaKem.encrypt(keyPair.publicKey, keyLen);
      const recoveredKey = rsaKem.decrypt(keyPair.privateKey, enc.encapsulation, keyLen);
      assert.strictEqual(recoveredKey, enc.key);
    });

    it('decrypt with a mismatching private key should NOT produce the original key', function () {
      const otherPair = generateRsaKeyPair();
      const enc = rsaKem.encrypt(keyPair.publicKey, 24);
      const wrongKey = rsaKem.decrypt(otherPair.privateKey, enc.encapsulation, 24);
      assert.notStrictEqual(wrongKey, enc.key);
    });
  });

  // -------------------------------------------------------------------------
  // 3. RSA‑KEM edge‑case & error handling
  // -------------------------------------------------------------------------
  describe('RSA‑KEM edge cases & error handling', function () {
    const keyPair = generateRsaKeyPair();
    const kdf = new forge.kem.kdf2(forge.md.sha256.create());
    const rsaKem = forge.kem.rsa.create(kdf);

    it('encrypt with keyLength = 0 should still produce a valid encapsulation', function () {
      const result = rsaKem.encrypt(keyPair.publicKey, 0);
      assert.ok(result.encapsulation);
      assert.strictEqual(result.key, '');
    });

    it('encrypt should throw when publicKey is missing or invalid', function () {
      assert.throws(() => rsaKem.encrypt(null, 16), /publicKey/);
      assert.throws(() => rsaKem.encrypt(undefined, 16), /publicKey/);
    });

    it('decrypt should throw when encapsulation is not a string', function () {
      assert.throws(() => rsaKem.decrypt(keyPair.privateKey, null, 16), /encapsulation/);
      assert.throws(() => rsaKem.decrypt(keyPair.privateKey, 12345, 16), /encapsulation/);
    });

    it('decrypt should throw when privateKey is missing', function () {
      const enc = rsaKem.encrypt(keyPair.publicKey, 16);
      assert.throws(() => rsaKem.decrypt(null, enc.encapsulation, 16), /privateKey/);
    });

    it('encrypt should never return an r value of 0 or 1 (internal check)', function () {
      // Run many iterations to gain confidence that the loop works.
      for (let i = 0; i < 20; ++i) {
        const { encapsulation } = rsaKem.encrypt(keyPair.publicKey, 16);
        // Decrypt to obtain r and ensure it is not all zeros (value 0) or all 0x01.
        const r = keyPair.privateKey.decrypt(encapsulation, 'NONE');
        // Convert to a BigInteger for comparison.
        const rInt = new forge.jsbn.BigInteger(forge.util.bytesToHex(r), 16);
        assert(rInt.compareTo(forge.jsbn.BigInteger.ONE) > 0, 'r must be > 1');
      }
    });
  });
});
