/**
 * Mocha tests for the PSS module (node-forge/lib/pss.js)
 *
 * The tests cover:
 *  - Exported API surface
 *  - Basic functionality of create, encode and verify
 *  - Legacy argument handling
 *  - Edge‑cases and error handling
 *
 * Run with:  mocha pss.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pss = require('node-forge/lib/pss');

describe('pss module API', () => {
  /** --------------------------------------------------------------
   *  1. Exported functions and their signatures
   * ----------------------------------------------------------- */
  it('should export a create function', () => {
    assert.strictEqual(typeof pss.create, 'function');
  });

  it('create should return an object exposing encode & verify', () => {
    const md = forge.md.sha256.create();
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());
    const obj = pss.create({ md, mgf, saltLength: 20 });
    assert.strictEqual(typeof obj.encode, 'function');
    assert.strictEqual(typeof obj.verify, 'function');
  });

  /** --------------------------------------------------------------
   *  2. Basic encode / verify round‑trip
   * ----------------------------------------------------------- */
  it('should correctly encode and verify a signature (deterministic salt)', () => {
    const md = forge.md.sha256.create();
    md.update('hello world');

    // deterministic 20‑byte salt (binary string)
    const saltBytes = 'a'.repeat(20);               // 0x61 repeated
    const saltBuf = forge.util.createBuffer(saltBytes, 'raw');

    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 20,
      salt: saltBuf          // forces the encoder to use this salt
    });

    const modBits = 2048;               // typical RSA key size
    const em = pssObj.encode(md, modBits); // encoded message (EM)

    // Verify using the same object (same sLen, same hash)
    const mHash = md.digest().getBytes();
    const verified = pssObj.verify(mHash, em, modBits);
    assert.strictEqual(verified, true);
  });

  /** --------------------------------------------------------------
   *  3. Legacy argument handling (md, mgf, saltLength)
   * ----------------------------------------------------------- */
  it('should accept legacy arguments (md, mgf, saltLength)', () => {
    const md = forge.md.sha256.create();
    md.update('legacy test');
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    // using three positional arguments
    const pssObj = pss.create(md, mgf, 20);
    assert.strictEqual(typeof pssObj.encode, 'function');
    assert.strictEqual(typeof pssObj.verify, 'function');

    const em = pssObj.encode(md, 2048);
    const mHash = md.digest().getBytes();
    const verified = pssObj.verify(mHash, em, 2048);
    assert.strictEqual(verified, true);
  });

  /** --------------------------------------------------------------
   *  4. Edge‑case: missing saltLength and no explicit salt
   * ----------------------------------------------------------- */
  it('should throw when neither saltLength nor salt is supplied', () => {
    const md = forge.md.sha256.create();
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    assert.throws(() => {
      pss.create({ md, mgf }); // no saltLength, no salt
    }, /Salt length not specified/);
  });

  /** --------------------------------------------------------------
   *  5. Edge‑case: salt length mismatch
   * ----------------------------------------------------------- */
  it('should throw when provided salt length does not match saltLength option', () => {
    const md = forge.md.sha256.create();
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());
    const wrongSalt = forge.util.createBuffer('short', 'raw'); // length 5

    assert.throws(() => {
      pss.create({
        md,
        mgf,
        saltLength: 20,
        salt: wrongSalt
      });
    }, /Given salt length does not match/);
  });

  /** --------------------------------------------------------------
   *  6. Edge‑case: encode with too small modulus (encoding error)
   * ----------------------------------------------------------- */
  it('should throw during encode when emLen is too small for given parameters', () => {
    const md = forge.md.sha256.create();
    md.update('tiny modulus');
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 20,
      // deterministic salt to avoid PRNG usage
      salt: forge.util.createBuffer('b'.repeat(20), 'raw')
    });

    // Choose modulus bits so that emLen < hLen + sLen + 2
    // For SHA‑256: hLen = 32, sLen = 20 => need emLen < 54.
    // emLen = ceil((modBits-1)/8). 53 octets => modBits <= 424.
    const tinyModBits = 400; // definitely too small

    assert.throws(() => {
      pssObj.encode(md, tinyModBits);
    }, /Message is too long to encrypt/);
  });

  /** --------------------------------------------------------------
   *  7. Edge‑case: verify with malformed EM (wrong trailer byte)
   * ----------------------------------------------------------- */
  it('should throw during verify when EM does not end with 0xBC', () => {
    const md = forge.md.sha256.create();
    md.update('trailer test');
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 20,
      salt: forge.util.createBuffer('c'.repeat(20), 'raw')
    });

    const em = pssObj.encode(md, 2048);
    // corrupt the last byte
    const corrupted = em.slice(0, -1) + String.fromCharCode(0x00);

    const mHash = md.digest().getBytes();
    assert.throws(() => {
      pssObj.verify(mHash, corrupted, 2048);
    }, /Encoded message does not end in 0xBC/);
  });

  /** --------------------------------------------------------------
   *  8. Edge‑case: verify with mismatching message hash (should return false)
   * ----------------------------------------------------------- */
  it('should return false when the provided message hash does not match', () => {
    const md = forge.md.sha256.create();
    md.update('original message');
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 20,
      salt: forge.util.createBuffer('d'.repeat(20), 'raw')
    });

    const em = pssObj.encode(md, 2048);
    // compute a different hash
    const otherMd = forge.md.sha256.create();
    otherMd.update('different message');
    const otherHash = otherMd.digest().getBytes();

    const result = pssObj.verify(otherHash, em, 2048);
    assert.strictEqual(result, false);
  });

  /** --------------------------------------------------------------
   *  9. Edge‑case: verify with insufficient emLen (inconsistent parameters)
   * ----------------------------------------------------------- */
  it('should throw during verify when emLen is too small for given parameters', () => {
    const md = forge.md.sha256.create();
    md.update('short EM test');
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 20,
      salt: forge.util.createBuffer('e'.repeat(20), 'raw')
    });

    const em = pssObj.encode(md, 2048);

    // Use a tiny modulus that forces emLen < hLen + sLen + 2
    const tinyModBits = 400;
    const mHash = md.digest().getBytes();

    assert.throws(() => {
      pssObj.verify(mHash, em, tinyModBits);
    }, /Inconsistent parameters to PSS signature verification/);
  });

  /** --------------------------------------------------------------
   * 10. Edge‑case: provide salt as a binary string (legacy handling)
   * ----------------------------------------------------------- */
  it('should accept a binary string as salt and correctly encode/verify', () => {
    const md = forge.md.sha256.create();
    md.update('string‑salt');
    const mgf = forge.mgf.mgf1.create(forge.md.sha256.create());

    const saltString = 'f'.repeat(20); // binary string, 0x66 repeated

    const pssObj = pss.create({
      md,
      mgf,
      saltLength: 20,
      salt: saltString          // string will be converted internally
    });

    const em = pssObj.encode(md, 2048);
    const mHash = md.digest().getBytes();
    const verified = pssObj.verify(mHash, em, 2048);
    assert.strictEqual(verified, true);
  });
});
