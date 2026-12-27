/**
 * Mocha test suite for lib/pss.js (node‑forge PKCS#1 PSS implementation)
 *
 * The tests cover:
 *   • Normal encode/verify round‑trip (random salt)
 *   • Deterministic encode/verify with a given salt
 *   • Edge cases (zero‑length salt, very small modulus)
 *   • Error handling (missing salt length, mismatched salt length,
 *     malformed encoded message, key‑size bit overflow)
 *   • Custom deterministic PRNG
 *
 * Run with: `mocha pss.test.js`
 */
const assert = require('assert');
const forge = require('node-forge');
const pss = require('node-forge/lib/pss'); // the module under test

// Helper to create a fresh MD and MGF instance for each test
function createHashAndMgf() {
  const md = forge.md.sha256.create();          // hLen = 32 bytes
  const mgf = forge.mgf.mgf1.create(md);
  return { md, mgf };
}

/**
 * Deterministic PRNG used for reproducible “random” salt.
 * It returns a repeating pattern of the supplied byte string.
 */
function deterministicPrng(pattern) {
  return {
    getBytesSync(num) {
      const result = [];
      for (let i = 0; i < num; ++i) {
        result.push(pattern.charCodeAt(i % pattern.length));
      }
      return String.fromCharCode.apply(null, result);
    }
  };
}

/**
 * Convert a hex string to a binary‑encoded string (Forge’s internal format).
 */
function hexToBytes(hex) {
  return forge.util.hexToBytes(hex);
}

/**
 * Simple helper to build a known‑salt PSS object.
 * @param {Number} saltLen – length of the salt in bytes
 * @param {String} saltHex – hex representation of the salt
 * @returns {Object} – {pssObj, md, mgf, saltBytes}
 */
function buildWithFixedSalt(saltLen, saltHex) {
  const { md, mgf } = createHashAndMgf();
  const saltBytes = hexToBytes(saltHex);
  const pssObj = pss.create({
    md,
    mgf,
    saltLength: saltLen,
    salt: forge.util.createBuffer(saltBytes)
  });
  return { pssObj, md, mgf, saltBytes };
}

/* -------------------------------------------------------------------------- *
 *                                 TEST SUITE                               *
 * -------------------------------------------------------------------------- */
describe('node‑forge/lib/pss.js', function () {

  /* ---------------------------------------------------------------------- *
   * 1. Basic encode → verify round‑trip (random salt)                        *
   * ---------------------------------------------------------------------- */
  it('should encode and verify a message with random salt', function () {
    const { md, mgf } = createHashAndMgf();
    const pssObj = pss.create({ md, mgf, saltLength: 20 }); // 20‑byte salt

    const message = 'The quick brown fox jumps over the lazy dog';
    md.update(message);
    const em = pssObj.encode(md, 1024); // 1024‑bit modulus

    // Re‑hash the same message for verification
    const md2 = forge.md.sha256.create();
    md2.update(message);
    const mHash = md2.digest().getBytes();

    const verified = pssObj.verify(mHash, em, 1024);
    assert.strictEqual(verified, true);
  });

  /* ---------------------------------------------------------------------- *
   * 2. Deterministic salt – encode must be verifiable and reproducible      *
   * ---------------------------------------------------------------------- */
  it('should produce a reproducible encoding when a fixed salt is supplied', function () {
    const saltLen = 8;
    const saltHex = 'a1b2c3d4e5f60708';
    const { pssObj, md, saltBytes } = buildWithFixedSalt(saltLen, saltHex);

    const msg = 'Deterministic test';
    md.update(msg);
    const em = pssObj.encode(md, 1024);

    // Verify with the same object (same salt)
    const md2 = forge.md.sha256.create();
    md2.update(msg);
    const mHash = md2.digest().getBytes();

    const verified = pssObj.verify(mHash, em, 1024);
    assert.strictEqual(verified, true);

    // Encode a second time – should yield identical EM because salt is fixed
    const md3 = forge.md.sha256.create();
    md3.update(msg);
    const em2 = pssObj.encode(md3, 1024);
    assert.strictEqual(em, em2);
  });

  /* ---------------------------------------------------------------------- *
   * 3. Zero‑length salt (sLen = 0)                                           *
   * ---------------------------------------------------------------------- */
  it('should work when saltLength is zero', function () {
    const { md, mgf } = createHashAndMgf();
    const pssObj = pss.create({ md, mgf, saltLength: 0 });

    const msg = 'No‑salt message';
    md.update(msg);
    const em = pssObj.encode(md, 1024);

    const md2 = forge.md.sha256.create();
    md2.update(msg);
    const mHash = md2.digest().getBytes();

    assert.strictEqual(pssObj.verify(mHash, em, 1024), true);
  });

  /* ---------------------------------------------------------------------- *
   * 4. Custom deterministic PRNG                                            *
   * ---------------------------------------------------------------------- */
  it('should use a custom PRNG to generate deterministic salt', function () {
    const { md, mgf } = createHashAndMgf();
    const pattern = 'deadbeef'; // 4‑byte pattern
    const customPrng = deterministicPrng(pattern);

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 12,
      prng: customPrng
    });

    const msg = 'Custom PRNG test';
    md.update(msg);
    const em = pssObj.encode(md, 1024);

    const md2 = forge.md.sha256.create();
    md2.update(msg);
    const mHash = md2.digest().getBytes();

    // Verify succeeds
    assert.strictEqual(pssObj.verify(mHash, em, 1024), true);

    // Extract the salt that was used (by decoding manually)
    // Re‑run encode with the same PRNG – the EM must be identical
    const md3 = forge.md.sha256.create();
    md3.update(msg);
    const em2 = pssObj.encode(md3, 1024);
    assert.strictEqual(em, em2);
  });

  /* ---------------------------------------------------------------------- *
   * 5. Missing salt length – should throw at creation time                *
   * ---------------------------------------------------------------------- */
  it('should throw when neither saltLength nor salt is provided', function () {
    const { md, mgf } = createHashAndMgf();
    assert.throws(() => {
      pss.create({ md, mgf });
    }, /Salt length not specified/);
  });

  /* ---------------------------------------------------------------------- *
   * 6. Mismatched salt length vs. provided salt                             *
   * ---------------------------------------------------------------------- */
  it('should throw when supplied salt length does not match actual salt size', function () {
    const { md, mgf } = createHashAndMgf();
    const wrongSalt = forge.util.createBuffer('short'); // 5 bytes
    assert.throws(() => {
      pss.create({
        md,
        mgf,
        saltLength: 10, // declare 10 but give 5
        salt: wrongSalt
      });
    }, /Given salt length does not match length of given salt/);
  });

  /* ---------------------------------------------------------------------- *
   * 7. Encoding error – message too long for the modulus                    *
   * ---------------------------------------------------------------------- */
  it('should throw an encoding error when emLen < hLen + sLen + 2', function () {
    const { md, mgf } = createHashAndMgf();
    const pssObj = pss.create({ md, mgf, saltLength: 0 });

    // Use a tiny modulus (e.g., 200 bits) which makes emLen = 25 bytes
    // SHA‑256 hLen = 32 bytes, so condition will be violated.
    const msg = 'Too big for tiny modulus';
    md.update(msg);
    assert.throws(() => {
      pssObj.encode(md, 200);
    }, /Message is too long to encrypt/);
  });

  /* ---------------------------------------------------------------------- *
   * 8. Verification error – EM does not end with 0xBC                      *
   * ---------------------------------------------------------------------- */
  it('should throw during verification if the trailing byte is not 0xBC', function () {
    const { md, mgf } = createHashAndMgf();
    const pssObj = pss.create({ md, mgf, saltLength: 0 });

    const msg = 'Invalid trailer';
    md.update(msg);
    const em = pssObj.encode(md, 1024);

    // Corrupt the last byte
    const corruptedEm = em.slice(0, -1) + String.fromCharCode(0x00);

    const md2 = forge.md.sha256.create();
    md2.update(msg);
    const mHash = md2.digest().getBytes();

    assert.throws(() => {
      pssObj.verify(mHash, corruptedEm, 1024);
    }, /Encoded message does not end in 0xBC/);
  });

  /* ---------------------------------------------------------------------- *
   * 9. Verification error – leftmost bits beyond keysize not zero          *
   * ---------------------------------------------------------------------- */
  it('should throw if bits beyond the keysize are not zero', function () {
    const { md, mgf } = createHashAndMgf();
    const pssObj = pss.create({ md, mgf, saltLength: 0 });

    const msg = 'Overflow bits';
    md.update(msg);
    const em = pssObj.encode(md, 1024);

    // Force the leftmost bit (outside the modulus) to 1.
    // For a 1024‑bit modulus, emBits = 1023, so the most‑significant bit of
    // the first byte must be cleared. We'll set it.
    const corruptedFirstByte = String.fromCharCode(em.charCodeAt(0) | 0x80);
    const corruptedEm = corruptedFirstByte + em.slice(1);

    const md2 = forge.md.sha256.create();
    md2.update(msg);
    const mHash = md2.digest().getBytes();

    assert.throws(() => {
      pssObj.verify(mHash, corruptedEm, 1024);
    }, /Bits beyond keysize not zero as expected/);
  });

  /* ---------------------------------------------------------------------- *
   * 10. Verification failure when the DB padding is incorrect            *
   * ---------------------------------------------------------------------- */
  it('should return false when the DB padding byte (0x01) is missing', function () {
    const { md, mgf } = createHashAndMgf();
    const pssObj = pss.create({ md, mgf, saltLength: 8 });

    const msg = 'Bad padding';
    md.update(msg);
    const em = pssObj.encode(md, 1024);

    // Decode the components to tamper with DB
    const emBits = 1024 - 1;
    const emLen = Math.ceil(emBits / 8);
    const hLen = md.digestLength;
    const maskLen = emLen - hLen - 1;

    const maskedDB = em.substr(0, maskLen);
    const h = em.substr(maskLen, hLen);
    const dbMask = mgf.generate(h, maskLen);
    // Reconstruct original DB
    let db = '';
    for (let i = 0; i < maskLen; ++i) {
      db += String.fromCharCode(maskedDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    // Flip the 0x01 marker to 0x00
    const checkLen = emLen - hLen - 8 - 2; // sLen = 8
    const corruptedDB = db.substring(0, checkLen) + String.fromCharCode(0x00) +
                        db.substring(checkLen + 1);

    // Re‑mask the DB
    let corruptedMaskedDB = '';
    for (let i = 0; i < maskLen; ++i) {
      corruptedMaskedDB += String.fromCharCode(
        corruptedDB.charCodeAt(i) ^ dbMask.charCodeAt(i)
      );
    }

    // Assemble corrupted EM (keep same H and trailer)
    const corruptedEm = corruptedMaskedDB + h + String.fromCharCode(0xbc);

    const md2 = forge.md.sha256.create();
    md2.update(msg);
    const mHash = md2.digest().getBytes();

    // verify should return false (not throw) because the padding check fails
    const result = pssObj.verify(mHash, corruptedEm, 1024);
    assert.strictEqual(result, false);
  });

});
