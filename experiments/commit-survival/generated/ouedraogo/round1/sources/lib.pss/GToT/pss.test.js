/**
 * Comprehensive Mocha test suite for lib/pss.js (node‑forge)
 *
 * The tests cover:
 *  1. Exported API extraction
 *  2. Basic functional validation of `create`, `encode` and `verify`
 *  3. Edge‑case and error‑handling scenarios
 *
 * Run with:
 *   mocha pss.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pss = require('node-forge/lib/pss'); // the module under test

/**
 * Helper: builds a deterministic PSS object using a fixed salt.
 *
 * @param {Number} saltLen – length of the salt in octets
 * @returns {{pssObj: Object, md: Object, salt: Object}}
 */
function buildDeterministicPSS(saltLen) {
  // 1. Message‑digest (SHA‑256) and MGF1 based on the same hash
  const md = forge.md.sha256.create();
  const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

  // 2. Fixed salt – a repeatable binary string of the requested length
  const saltBytes = 'a'.repeat(saltLen); // simple ASCII -> 1 byte per char
  const salt = forge.util.createBuffer(saltBytes, 'raw');

  // 3. Create the PSS scheme object
  const pssObj = pss.create({
    md,
    mgf,
    saltLength: saltLen,
    salt // provide the explicit salt so no randomness is involved
  });

  return {pssObj, md, salt};
}

/**
 * Extracted exported functions (for documentation purposes)
 *
 *   pss.create(options) → { encode(md, modBits), verify(mHash, em, modBits) }
 *
 *   - options.md            : forge message‑digest instance (required)
 *   - options.mgf           : forge MGF instance (required)
 *   - options.saltLength    : length of the salt (optional if `salt` given)
 *   - options.prng          : PRNG to generate a salt (optional)
 *   - options.salt          : explicit forge.util.ByteBuffer salt (optional)
 *
 *   encode(md, modBits) → binary‑encoded string (EM)
 *   verify(mHash, em, modBits) → boolean (true = valid)
 */

describe('node‑forge PSS module', function () {
  const SALT_LEN = 20; // 20 octets – typical for RSA‑PSS

  describe('pss.create – basic construction', function () {
    it('should create a PSS object when all required options are supplied', function () {
      const { pssObj } = buildDeterministicPSS(SALT_LEN);
      assert.ok(pssObj);
      assert.strictEqual(typeof pssObj.encode, 'function');
      assert.strictEqual(typeof pssObj.verify, 'function');
    });

    it('should accept legacy three‑argument signature (md, mgf, saltLength)', function () {
      const md = forge.md.sha256.create();
      const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());
      const legacyObj = pss.create(md, mgf, SALT_LEN);
      assert.ok(legacyObj);
      assert.strictEqual(typeof legacyObj.encode, 'function');
      assert.strictEqual(typeof legacyObj.verify, 'function');
    });

    it('should throw if neither saltLength nor explicit salt is given', function () {
      const md = forge.md.sha256.create();
      const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());
      assert.throws(() => {
        pss.create({ md, mgf }); // missing saltLength & salt
      }, /Salt length not specified or specific salt not given/);
    });

    it('should throw if explicit salt length mismatches provided saltLength', function () {
      const md = forge.md.sha256.create();
      const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());
      const shortSalt = forge.util.createBuffer('short', 'raw'); // 5 bytes
      assert.throws(() => {
        pss.create({ md, mgf, saltLength: SALT_LEN, salt: shortSalt });
      }, /Given salt length does not match length of given salt/);
    });
  });

  describe('pss.encode – normal operation', function () {
    const { pssObj, md } = buildDeterministicPSS(SALT_LEN);
    const message = 'The quick brown fox jumps over the lazy dog';

    it('should encode a message digest into a correctly sized EM string', function () {
      md.start();
      md.update(message);
      const em = pssObj.encode(md, 1024); // 1024‑bit modulus (typical RSA key)
      // EM must be a binary string of length ceil((modBits‑1)/8)
      const expectedLen = Math.ceil((1024 - 1) / 8);
      assert.strictEqual(typeof em, 'string');
      assert.strictEqual(em.length, expectedLen);
    });

    it('should produce a deterministic EM when a fixed salt is used', function () {
      md.start();
      md.update(message);
      const em1 = pssObj.encode(md, 1024);
      md.start();
      md.update(message);
      const em2 = pssObj.encode(md, 1024);
      assert.strictEqual(em1, em2, 'EM should be identical for same inputs and fixed salt');
    });
  });

  describe('pss.verify – normal operation', function () {
    const { pssObj, md } = buildDeterministicPSS(SALT_LEN);
    const message = 'Hello, world!';

    it('should verify a correctly generated signature (true)', function () {
      md.start();
      md.update(message);
      const em = pssObj.encode(md, 1024);
      const mHash = md.digest().getBytes(); // raw binary hash
      const ok = pssObj.verify(mHash, em, 1024);
      assert.strictEqual(ok, true);
    });

    it('should reject a tampered EM (false)', function () {
      md.start();
      md.update(message);
      const em = pssObj.encode(md, 1024);
      // Flip a single bit in the middle of the EM
      const tampered = em.split('').map((c, i) => (i === Math.floor(em.length / 2) ? String.fromCharCode(c.charCodeAt(0) ^ 0x01) : c)).join('');
      const mHash = md.digest().getBytes();
      const ok = pssObj.verify(mHash, tampered, 1024);
      assert.strictEqual(ok, false);
    });
  });

  describe('pss.encode – edge‑case error handling', function () {
    const { pssObj, md } = buildDeterministicPSS(SALT_LEN);
    const message = 'edge case test';

    it('should throw when modulus size is too small for the given salt/hLen', function () {
      md.start();
      md.update(message);
      // Compute minimal bits that will cause the length check to fail:
      // emLen < hLen + sLen + 2  →  emLen = hLen + sLen + 1
      const hLen = md.digestLength; // 32 for SHA‑256
      const minEmLen = hLen + SALT_LEN + 1;
      const tooSmallModBits = (minEmLen * 8) - 1; // guarantees ceil((modBits‑1)/8) = minEmLen
      assert.throws(() => {
        pssObj.encode(md, tooSmallModBits);
      }, /Message is too long to encrypt/);
    });
  });

  describe('pss.verify – edge‑case error handling', function () {
    const { pssObj, md } = buildDeterministicPSS(SALT_LEN);
    const message = 'verification edge cases';

    let validEM, mHash;
    before(function () {
      md.start();
      md.update(message);
      validEM = pssObj.encode(md, 1024);
      mHash = md.digest().getBytes();
    });

    it('should throw if the trailing byte is not 0xBC', function () {
      // Replace last byte (0xBC) with 0x00
      const broken = validEM.slice(0, -1) + String.fromCharCode(0x00);
      assert.throws(() => {
        pssObj.verify(mHash, broken, 1024);
      }, /Encoded message does not end in 0xBC/);
    });

    it('should throw if leftmost unused bits are not zero', function () {
      // Use a modulus size that is not a multiple of 8 to force non‑zero unused bits
      const oddModBits = 1023; // 1023 bits → emLen = ceil(1022/8) = 128 bytes, 6 unused bits
      const em = pssObj.encode(md, oddModBits);
      // Manually set a non‑zero bit in the unused region (the most‑significant bits of first byte)
      const mask = 0xFF << (8 - (8 * Math.ceil((oddModBits - 1) / 8) - oddModBits));
      const corruptedFirstByte = String.fromCharCode(em.charCodeAt(0) | mask);
      const corruptedEM = corruptedFirstByte + em.slice(1);
      assert.throws(() => {
        pssObj.verify(mHash, corruptedEM, oddModBits);
      }, /Bits beyond keysize not zero as expected/);
    });

    it('should throw if the 0x01 marker is missing from DB', function () {
      // Corrupt the 0x01 marker (position after PS) by turning it into 0x02
      const hLen = md.digestLength;
      const emLen = Math.ceil((1024 - 1) / 8);
      const maskLen = emLen - hLen - 1;
      const maskedDB = validEM.substr(0, maskLen);
      const H = validEM.substr(maskLen, hLen);
      const trailer = validEM.charAt(emLen - 1); // 0xBC

      // Re‑derive DB (unmasked) to locate the marker – easier: just flip the byte at position `emLen - hLen - SALT_LEN - 2`
      const markerPos = emLen - hLen - SALT_LEN - 2;
      const corruptedMaskedDB = maskedDB.substr(0, markerPos) +
        String.fromCharCode(maskedDB.charCodeAt(markerPos) ^ 0x01) + // flip 0x01 → 0x00 (or any non‑0x01)
        maskedDB.slice(markerPos + 1);
      const corruptedEM = corruptedMaskedDB + H + trailer;

      assert.throws(() => {
        pssObj.verify(mHash, corruptedEM, 1024);
      }, /Inconsistent PSS signature, 0x01 marker not found/);
    });
  });
});
