/**
 * Mocha test suite for the `node-forge/lib/pss` module.
 *
 * The tests cover:
 *   - creation of the PSS scheme (legacy args, option object, custom PRNG, explicit salt)
 *   - successful encoding and verification round‑trip
 *   - handling of error conditions in both `encode` and `verify`
 *
 * Run with:  mocha pss.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pss = require('node-forge/lib/pss');

describe('node-forge PSS implementation', function () {
  // Helper: deterministic PRNG that returns a repeated byte pattern
  const deterministicPrng = (byte = 0xAA) => ({
    getBytesSync: len => String.fromCharCode(...new Uint8Array(len).fill(byte))
  });

  // Common parameters for the tests
  const hashAlg = forge.md.sha256.create();          // hLen = 32 bytes
  const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());
  const modBits = 1024;                               // typical RSA key size (emLen = 128)
  const saltLen = 20;                                 // arbitrary non‑zero length

  /**
   * Returns a fresh digest (binary string) of the supplied message.
   */
  function digestOf(msg) {
    const md = forge.md.sha256.create();
    md.update(msg);
    return md.digest().getBytes();
  }

  describe('pss.create', function () {
    it('should accept legacy arguments (hash, mgf, saltLength)', function () {
      const p = pss.create(hashAlg, mgf, saltLen);
      assert.ok(p.encode);
      assert.ok(p.verify);
    });

    it('should accept an options object with explicit saltLength', function () {
      const p = pss.create({
        md: hashAlg,
        mgf: mgf,
        saltLength: saltLen
      });
      assert.ok(p.encode);
      assert.ok(p.verify);
    });

    it('should accept an explicit salt buffer', function () {
      const saltBytes = '\x01'.repeat(saltLen);
      const p = pss.create({
        md: hashAlg,
        mgf: mgf,
        salt: forge.util.createBuffer(saltBytes)
      });
      // internal `sLen` is derived from the supplied salt
      assert.ok(p.encode);
      assert.ok(p.verify);
    });

    it('should use a custom PRNG when supplied', function () {
      const customPrng = deterministicPrng(0x5A);
      const p = pss.create({
        md: hashAlg,
        mgf: mgf,
        saltLength: saltLen,
        prng: customPrng
      });
      // Encode a simple hash; the deterministic PRNG guarantees a known salt
      const dummyHash = digestOf('dummy');
      const em = p.encode({ digest: () => ({ getBytes: () => dummyHash }) }, modBits);
      // The encoded message must end with 0xBC
      assert.strictEqual(em.charCodeAt(em.length - 1), 0xBC);
    });

    it('should throw if neither saltLength nor salt is provided', function () {
      assert.throws(() => {
        pss.create({
          md: hashAlg,
          mgf: mgf
          // missing saltLength / salt
        });
      }, /Salt length not specified/);
    });

    it('should throw if supplied salt length mismatches the declared saltLength', function () {
      const wrongSalt = forge.util.createBuffer('\x00'.repeat(saltLen + 1));
      assert.throws(() => {
        pss.create({
          md: hashAlg,
          mgf: mgf,
          saltLength: saltLen,
          salt: wrongSalt
        });
      }, /Given salt length does not match/);
    });
  });

  describe('pss.encode / pss.verify round‑trip', function () {
    let pssObj;
    const message = 'The quick brown fox jumps over the lazy dog';
    const mHash = digestOf(message);

    beforeEach(function () {
      // Use deterministic PRNG so that encode is repeatable
      const prng = deterministicPrng(0x7F);
      pssObj = pss.create({
        md: hashAlg,
        mgf: mgf,
        saltLength: saltLen,
        prng: prng
      });
    });

    it('should encode a message hash and verify it successfully', function () {
      const em = pssObj.encode({ digest: () => ({ getBytes: () => mHash }) }, modBits);
      // Length must be ceil((modBits‑1)/8)
      const expectedLen = Math.ceil((modBits - 1) / 8);
      assert.strictEqual(em.length, expectedLen);
      // The last byte must be 0xBC
      assert.strictEqual(em.charCodeAt(em.length - 1), 0xBC);
      // Verification should return true
      const ok = pssObj.verify(mHash, em, modBits);
      assert.ok(ok);
    });

    it('should return false when the message hash does not match', function () {
      const em = pssObj.encode({ digest: () => ({ getBytes: () => mHash }) }, modBits);
      const otherHash = digestOf('different message');
      const ok = pssObj.verify(otherHash, em, modBits);
      assert.strictEqual(ok, false);
    });

    it('should reject an encoded message with a corrupted trailer byte', function () {
      const em = pssObj.encode({ digest: () => ({ getBytes: () => mHash }) }, modBits);
      // Corrupt the final 0xBC byte
      const corrupted = em.slice(0, -1) + String.fromCharCode(0x00);
      assert.throws(() => {
        pssObj.verify(mHash, corrupted, modBits);
      }, /Encoded message does not end in 0xBC/);
    });

    it('should reject when the leftmost unused bits are not zero', function () {
      // Encode normally first
      const em = pssObj.encode({ digest: () => ({ getBytes: () => mHash }) }, modBits);
      // Flip a bit in the first byte that lies outside the modulus size
      const emLen = Math.ceil((modBits - 1) / 8);
      const extraBits = 8 * emLen - (modBits - 1);
      const mask = 0xFF >> extraBits; // bits that must be zero
      // Force a non‑zero value in those bits
      const firstByte = em.charCodeAt(0) | mask;
      const corrupted = String.fromCharCode(firstByte) + em.slice(1);
      assert.throws(() => {
        pssObj.verify(mHash, corrupted, modBits);
      }, /Bits beyond keysize not zero/);
    });

    it('should reject when the DB padding is malformed (missing 0x01 marker)', function () {
      const em = pssObj.encode({ digest: () => ({ getBytes: () => mHash }) }, modBits);
      // Decode DB part, replace the 0x01 marker with 0x00
      const hLen = hashAlg.digestLength;
      const maskLen = Math.ceil((modBits - 1) / 8) - hLen - 1;
      const mgfMask = mgf.generate(em.substr(maskLen, hLen), maskLen);
      // Re‑compute DB to manipulate it
      let db = '';
      for (let i = 0; i < maskLen; ++i) {
        db += String.fromCharCode(em.charCodeAt(i) ^ mgfMask.charCodeAt(i));
      }
      // Zero‑out the 0x01 marker (it is at position `maskLen - saltLen - 1`)
      const markerPos = maskLen - saltLen - 1;
      const corruptedDB = db.substr(0, markerPos) + '\x00' + db.substr(markerPos + 1);
      // Re‑mask DB
      let newMaskedDB = '';
      for (let i = 0; i < maskLen; ++i) {
        newMaskedDB += String.fromCharCode(corruptedDB.charCodeAt(i) ^ mgfMask.charCodeAt(i));
      }
      // Assemble a corrupted EM
      const corruptedEM = newMaskedDB + em.substr(maskLen, hLen + 1);
      assert.throws(() => {
        pssObj.verify(mHash, corruptedEM, modBits);
      }, /0x01 marker not found/);
    });
  });

  describe('pss.encode error handling', function () {
    it('should throw when the modulus is too small for the given parameters', function () {
      const tinyModBits = 16; // far too small for SHA‑256 + salt
      const p = pss.create({
        md: hashAlg,
        mgf: mgf,
        saltLength: saltLen,
        prng: deterministicPrng()
      });
      const dummyHash = digestOf('x');
      assert.throws(() => {
        p.encode({ digest: () => ({ getBytes: () => dummyHash }) }, tinyModBits);
      }, /Message is too long to encrypt/);
    });
  });
});
