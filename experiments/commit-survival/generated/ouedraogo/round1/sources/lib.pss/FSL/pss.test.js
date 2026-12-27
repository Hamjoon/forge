const assert = require('assert');
const forge = require('node-forge');
const pss = require('node-forge/lib/pss');

describe('node-forge/lib/pss', function () {
  // Helper to create a deterministic PRNG (always returns zero‑bytes)
  const zeroPrng = {
    getBytesSync: (len) => '\x00'.repeat(len)
  };

  // Common objects used by many tests
  let md, mgf, saltBuf, saltStr;

  beforeEach(function () {
    // SHA‑256 digest (hLen = 32)
    md = forge.md.sha256.create();
    md.update('The quick brown fox jumps over the lazy dog');

    // MGF1 based on SHA‑256
    mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    // 20‑byte deterministic salt (ASCII “a”)
    saltStr = 'a'.repeat(20);
    saltBuf = forge.util.createBuffer(saltStr, 'raw');
  });

  describe('pss.create', function () {
    it('throws when neither saltLength nor salt is provided', function () {
      assert.throws(() => {
        pss.create({ md, mgf });
      }, /Salt length not specified/);
    });

    it('throws when provided salt length does not match saltLength option', function () {
      assert.throws(() => {
        pss.create({ md, mgf, saltLength: 16, salt: saltBuf });
      }, /Given salt length does not match length of given salt/);
    });
  });

  describe('encode / verify (happy path)', function () {
    const modBits = 1024; // typical RSA key size

    it('produces a correctly sized EM and verifies it', function () {
      const pssObj = pss.create({ md, mgf, saltLength: 20, prng: zeroPrng });

      const em = pssObj.encode(md, modBits);
      const emLen = Math.ceil((modBits - 1) / 8);
      // EM must have the expected length
      assert.strictEqual(em.length, emLen);
      // EM must end with the trailer byte 0xbc
      assert.strictEqual(em.charCodeAt(emLen - 1), 0xbc);

      // Verify using the same hash and modulus size
      const mHash = md.digest().getBytes();
      const verified = pssObj.verify(mHash, em, modBits);
      assert.strictEqual(verified, true);
    });

    it('produces deterministic output when a fixed salt is supplied', function () {
      const pssObj = pss.create({ md, mgf, salt: saltBuf });

      const em1 = pssObj.encode(md, modBits);
      const em2 = pssObj.encode(md, modBits);
      // With a fixed salt the two encodings must be identical
      assert.strictEqual(em1, em2);
    });
  });

  describe('encode error handling', function () {
    it('throws when the message is too long for the given modulus', function () {
      const tinyModBits = 400; // forces emLen < hLen + sLen + 2 for SHA‑256 + 20‑byte salt
      const pssObj = pss.create({ md, mgf, saltLength: 20, prng: zeroPrng });

      assert.throws(() => {
        pssObj.encode(md, tinyModBits);
      }, /Message is too long/);
    });
  });

  describe('verify error handling', function () {
    const modBits = 1024;
    let pssObj, em, mHash;

    beforeEach(function () {
      pssObj = pss.create({ md, mgf, saltLength: 20, prng: zeroPrng });
      em = pssObj.encode(md, modBits);
      mHash = md.digest().getBytes();
    });

    it('throws when the trailer byte is not 0xbc', function () {
      // corrupt the last byte
      const badEm = em.slice(0, -1) + String.fromCharCode(0x00);
      assert.throws(() => {
        pssObj.verify(mHash, badEm, modBits);
      }, /Encoded message does not end in 0xBC/);
    });

    it('throws when bits beyond the keysize are not zero', function () {
      // Use a modulus size that is not a multiple of 8 (e.g., 1023 bits)
      const oddModBits = 1023;
      const oddPssObj = pss.create({ md, mgf, saltLength: 20, prng: zeroPrng });
      const oddEm = oddPssObj.encode(md, oddModBits);

      // Flip the top two bits of the first byte (they must be zero)
      const firstByte = oddEm.charCodeAt(0);
      const corruptedFirst = String.fromCharCode(firstByte | 0b11000000);
      const corruptedEm = corruptedFirst + oddEm.slice(1);

      assert.throws(() => {
        oddPssObj.verify(mHash, corruptedEm, oddModBits);
      }, /Bits beyond keysize not zero/);
    });

    it('throws when leftmost DB octets are not zero or missing 0x01 marker', function () {
      // Decode the internal DB to tamper with it
      const emBits = modBits - 1;
      const emLen = Math.ceil(emBits / 8);
      const hLen = md.digestLength;
      const maskLen = emLen - hLen - 1;

      const maskedDB = em.substr(0, maskLen);
      const H = em.substr(maskLen, hLen);
      const dbMask = mgf.generate(H, maskLen);

      // Recover DB (maskedDB XOR dbMask) – same logic as in verify
      let DB = '';
      for (let i = 0; i < maskLen; ++i) {
        DB += String.fromCharCode(maskedDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
      }

      // Zero out the leftmost padding bytes, then replace the 0x01 marker with 0x00
      const checkLen = emLen - hLen - 20 - 2; // sLen = 20
      const badDB = DB.slice(0, checkLen) + String.fromCharCode(0x00) + DB.slice(checkLen + 1);

      // Re‑mask the DB to produce a malformed EM
      let badMaskedDB = '';
      for (let i = 0; i < maskLen; ++i) {
        badMaskedDB += String.fromCharCode(badDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
      }

      // Re‑apply the left‑most zero‑bit mask (same as encode does)
      const mask = (0xFF00 >> (8 * emLen - emBits)) & 0xFF;
      const finalMasked = String.fromCharCode(badMaskedDB.charCodeAt(0) & ~mask) + badMaskedDB.slice(1);
      const badEm = finalMasked + H + String.fromCharCode(0xbc);

      assert.throws(() => {
        pssObj.verify(mHash, badEm, modBits);
      }, /0x01 marker not found/);
    });

    it('throws when emLen is too short for verification parameters', function () {
      const tinyModBits = 400; // forces emLen < hLen + sLen + 2
      const pssObjTiny = pss.create({ md, mgf, saltLength: 20, prng: zeroPrng });
      // Even though encode would throw, we can fabricate a short EM to hit the verify check
      const shortEm = '\x00'.repeat(10);
      assert.throws(() => {
        pssObjTiny.verify(mHash, shortEm, tinyModBits);
      }, /Inconsistent parameters to PSS signature verification/);
    });
  });

  describe('verify returns false on hash mismatch', function () {
    const modBits = 1024;
    let pssObj, em, wrongHash;

    beforeEach(function () {
      pssObj = pss.create({ md, mgf, saltLength: 20, prng: zeroPrng });
      em = pssObj.encode(md, modBits);
      // Compute a different hash (different message)
      const otherMd = forge.md.sha256.create();
      otherMd.update('Completely different message');
      wrongHash = otherMd.digest().getBytes();
    });

    it('returns false when the provided message hash does not match', function () {
      const result = pssObj.verify(wrongHash, em, modBits);
      assert.strictEqual(result, false);
    });
  });
});
