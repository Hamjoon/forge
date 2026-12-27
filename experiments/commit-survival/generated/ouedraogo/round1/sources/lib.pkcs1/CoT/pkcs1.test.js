/**
 * Mocha test suite for lib/pkcs1.js (node-forge)
 *
 * The tests cover:
 *  - Exported functions and their signatures
 *  - Basic functional correctness of encode/decode
 *  - Edge‑case handling and exception details
 *  - Legacy argument forms
 *  - Custom hash / MGF1 usage
 *
 * Run with:  mocha pkcs1.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs1 = require('node-forge/lib/pkcs1');

// -----------------------------------------------------------------------------
// 1. Exported functions & signatures
// -----------------------------------------------------------------------------
/**
 * Exported API (as of the source provided):
 *
 *  pkcs1.encode_rsa_oaep(key, message, options)
 *      - key      : RSA key object (must expose n.bitLength())
 *      - message  : string (raw bytes)
 *      - options  : object { label?, seed?, md?, mgf1?:{md?} }
 *        OR legacy positional args: (key, message, label:string, seed?, md?)
 *
 *  pkcs1.decode_rsa_oaep(key, em, options)
 *      - key      : RSA key object
 *      - em       : encoded message (string, raw bytes)
 *      - options  : object { label?, md?, mgf1?:{md?} }
 *        OR legacy positional args: (key, em, label:string, md?)
 *
 *  (Internal) function rsa_mgf1(seed, maskLength, hash) is NOT exported.
 *  Its behaviour is exercised through encode/decode.
 */
// -----------------------------------------------------------------------------


describe('pkcs1 module', function () {
  // Use a relatively small RSA key so the tests run quickly.
  // 512‑bit is sufficient for OAEP padding tests (no real security claim).
  let keyPair;

  before(function () {
    this.timeout(5000); // key generation can be a little slow
    keyPair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  });

  // -------------------------------------------------------------------------
  // Helper utilities
  // -------------------------------------------------------------------------
  function sha256Digest() {
    return forge.md.sha256.create();
  }

  // -------------------------------------------------------------------------
  // 2. Basic encode/decode round‑trip
  // -------------------------------------------------------------------------
  it('should correctly encode and decode a short message (default SHA‑1)', function () {
    const msg = 'Hello OAEP';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg);
    const decoded = pkcs1.decode_rsa_oaep(keyPair.privateKey, em);
    assert.strictEqual(decoded, msg);
  });

  it('should round‑trip with a custom label', function () {
    const msg = 'Label test';
    const label = 'my‑label';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg, {label});
    const decoded = pkcs1.decode_rsa_oaep(keyPair.privateKey, em, {label});
    assert.strictEqual(decoded, msg);
  });

  it('should round‑trip when a custom seed is supplied (seed length = digest length)', function () {
    const msg = 'Seed test';
    const md = forge.md.sha1.create(); // default digest length = 20 bytes
    const seed = forge.random.getBytes(md.digestLength);
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg, {seed, md});
    const decoded = pkcs1.decode_rsa_oaep(keyPair.privateKey, em, {md});
    assert.strictEqual(decoded, msg);
  });

  it('should round‑trip using SHA‑256 for OAEP and MGF1', function () {
    const msg = 'SHA‑256 OAEP';
    const md = sha256Digest();
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg, {
      md,
      mgf1: { md: sha256Digest() }
    });
    const decoded = pkcs1.decode_rsa_oaep(keyPair.privateKey, em, {
      md,
      mgf1: { md: sha256Digest() }
    });
    assert.strictEqual(decoded, msg);
  });

  // -------------------------------------------------------------------------
  // 3. Legacy argument handling
  // -------------------------------------------------------------------------
  it('should accept legacy positional arguments (label, seed, md)', function () {
    const msg = 'Legacy args';
    const md = forge.md.sha1.create();
    const seed = forge.random.getBytes(md.digestLength);
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg, 'legacy‑label', seed, md);
    const decoded = pkcs1.decode_rsa_oaep(keyPair.privateKey, em, 'legacy‑label', md);
    assert.strictEqual(decoded, msg);
  });

  // -------------------------------------------------------------------------
  // 4. Edge‑case: message too long
  // -------------------------------------------------------------------------
  it('should throw when the message exceeds the maximum OAEP length', function () {
    const keyLength = Math.ceil(keyPair.publicKey.n.bitLength() / 8);
    const md = forge.md.sha1.create();
    const maxMessageLen = keyLength - 2 * md.digestLength - 2;

    const tooLongMessage = 'A'.repeat(maxMessageLen + 1); // one byte too many

    assert.throws(
      () => pkcs1.encode_rsa_oaep(keyPair.publicKey, tooLongMessage),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'RSAES-OAEP input message length is too long.');
        assert.strictEqual(err.length, tooLongMessage.length);
        assert.strictEqual(err.maxLength, maxMessageLen);
        return true;
      }
    );
  });

  // -------------------------------------------------------------------------
  // 5. Edge‑case: invalid seed length
  // -------------------------------------------------------------------------
  it('should throw if supplied seed length does not match digest length', function () {
    const md = forge.md.sha1.create(); // 20‑byte digest
    const badSeed = forge.random.getBytes(md.digestLength - 1); // too short

    assert.throws(
      () => pkcs1.encode_rsa_oaep(keyPair.publicKey, 'msg', {seed: badSeed, md}),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(
          err.message,
          'Invalid RSAES-OAEP seed. The seed length must match the digest length.'
        );
        assert.strictEqual(err.seedLength, badSeed.length);
        assert.strictEqual(err.digestLength, md.digestLength);
        return true;
      }
    );
  });

  // -------------------------------------------------------------------------
  // 6. Edge‑case: encoded message length mismatch on decode
  // -------------------------------------------------------------------------
  it('should throw when the encoded message length does not equal key length', function () {
    const em = 'short'; // obviously wrong length
    assert.throws(
      () => pkcs1.decode_rsa_oaep(keyPair.privateKey, em),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'RSAES-OAEP encoded message length is invalid.');
        assert.strictEqual(err.length, em.length);
        const expected = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
        assert.strictEqual(err.expectedLength, expected);
        return true;
      }
    );
  });

  // -------------------------------------------------------------------------
  // 7. Edge‑case: tampered padding should be detected
  // -------------------------------------------------------------------------
  it('should detect invalid padding after tampering', function () {
    const msg = 'Tamper test';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg);
    // Flip a byte somewhere in the maskedSeed part (first byte after leading 0)
    const tampered = '\x00' + String.fromCharCode(em.charCodeAt(1) ^ 0xFF) + em.slice(2);
    assert.throws(
      () => pkcs1.decode_rsa_oaep(keyPair.privateKey, tampered),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'Invalid RSAES-OAEP padding.');
        return true;
      }
    );
  });

  // -------------------------------------------------------------------------
  // 8. Edge‑case: key too short for chosen hash (SHA‑256 with 512‑bit key)
  // -------------------------------------------------------------------------
  it('should reject decoding when key length is insufficient for the hash', function () {
    // 512‑bit key with SHA‑256: required min length = 2*32+2 = 66 bytes (528 bits)
    // Our key is 64 bytes, so it should error.
    const md = sha256Digest();
    const msg = 'Short key test';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, msg, {md, mgf1: {md}});
    assert.throws(
      () => pkcs1.decode_rsa_oaep(keyPair.privateKey, em, {md, mgf1: {md}}),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'RSAES-OAEP key is too short for the hash function.');
        return true;
      }
    );
  });
});
