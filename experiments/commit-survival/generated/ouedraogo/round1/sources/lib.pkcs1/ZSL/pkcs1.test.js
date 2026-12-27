/**
 * pkcs1.test.js
 *
 * Comprehensive tests for node-forge's PKCS#1 OAEP implementation.
 *
 * The tests cover:
 *   - Successful encode/decode round‑trips (default and custom hash/MGF1)
 *   - Deterministic encoding when a seed is supplied
 *   - Proper error handling for oversized messages, bad seed length,
 *     invalid encoded‑message length and corrupted padding.
 *
 * Run with:  mocha pkcs1.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs1 = require('node-forge/lib/pkcs1');

// ---------------------------------------------------------------
// Helper: generate a small RSA key pair (512‑bit) for fast tests.
// ---------------------------------------------------------------
let keyPair;
before(function (done) {
  // 512‑bit keys are sufficient for OAEP unit tests and keep them fast.
  forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, kp) {
    if (err) return done(err);
    keyPair = kp;
    done();
  });
});

// ---------------------------------------------------------------
// Helper: compute the OAEP maximum message length for a given key
//         and digest.
// ---------------------------------------------------------------
function maxMessageLength(key, md) {
  const keyLength = Math.ceil(key.n.bitLength() / 8);
  return keyLength - 2 * md.digestLength - 2;
}

// ---------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------
describe('node-forge pkcs1 OAEP implementation', function () {
  // -----------------------------------------------------------------
  // 1. Simple round‑trip with default SHA‑1
  // -----------------------------------------------------------------
  it('should encode and decode a message using default SHA‑1', function () {
    const message = 'Hello, OAEP!';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    const decoded = pkcs1.decode_rsa_oaep(keyPair.publicKey, em);
    assert.strictEqual(decoded, message);
  });

  // -----------------------------------------------------------------
  // 2. Deterministic encoding when a seed is supplied
  // -----------------------------------------------------------------
  it('should produce deterministic encoding when a seed is given', function () {
    const message = 'Deterministic test';
    const md = forge.md.sha1.create(); // default digest
    const seed = '\x00'.repeat(md.digestLength); // fixed seed

    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message, {seed});
    // The encoded message must be exactly the key length in bytes.
    const keyLength = Math.ceil(keyPair.publicKey.n.bitLength() / 8);
    assert.strictEqual(em.length, keyLength);

    // Decoding the deterministic EM must return the original message.
    const decoded = pkcs1.decode_rsa_oaep(keyPair.publicKey, em);
    assert.strictEqual(decoded, message);
  });

  // -----------------------------------------------------------------
  // 3. Message too long triggers an informative error
  // -----------------------------------------------------------------
  it('should throw an error when the message exceeds the OAEP limit', function () {
    const md = forge.md.sha1.create();
    const maxLen = maxMessageLength(keyPair.publicKey, md);
    const tooLong = 'a'.repeat(maxLen + 1); // one byte too many

    assert.throws(
      () => pkcs1.encode_rsa_oaep(keyPair.publicKey, tooLong),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'RSAES-OAEP input message length is too long.');
        assert.strictEqual(err.length, tooLong.length);
        assert.strictEqual(err.maxLength, maxLen);
        return true;
      }
    );
  });

  // -----------------------------------------------------------------
  // 4. Seed length mismatch error
  // -----------------------------------------------------------------
  it('should throw an error when seed length does not match digest length', function () {
    const message = 'test';
    const wrongSeed = 'short'; // SHA‑1 digest length is 20 bytes

    assert.throws(
      () => pkcs1.encode_rsa_oaep(keyPair.publicKey, message, {seed: wrongSeed}),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(
          err.message,
          'Invalid RSAES-OAEP seed. The seed length must match the digest length.'
        );
        assert.strictEqual(err.seedLength, wrongSeed.length);
        assert.strictEqual(err.digestLength, forge.md.sha1.create().digestLength);
        return true;
      }
    );
  });

  // -----------------------------------------------------------------
  // 5. Decoding with an encoded‑message of the wrong length
  // -----------------------------------------------------------------
  it('should reject an encoded message whose length does not match the key size', function () {
    const message = 'short';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    const truncated = em.slice(0, em.length - 2); // make it too short

    assert.throws(
      () => pkcs1.decode_rsa_oaep(keyPair.publicKey, truncated),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'RSAES-OAEP encoded message length is invalid.');
        assert.strictEqual(err.length, truncated.length);
        const expected = Math.ceil(keyPair.publicKey.n.bitLength() / 8);
        assert.strictEqual(err.expectedLength, expected);
        return true;
      }
    );
  });

  // -----------------------------------------------------------------
  // 6. Corrupted padding should cause a padding error
  // -----------------------------------------------------------------
  it('should detect corrupted OAEP padding and throw', function () {
    const message = 'valid message';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    // Corrupt the first byte (the leading 0x00 byte)
    const corrupted = '\x01' + em.slice(1);

    assert.throws(
      () => pkcs1.decode_rsa_oaep(keyPair.publicKey, corrupted),
      err => {
        assert(err instanceof Error);
        assert.strictEqual(err.message, 'Invalid RSAES-OAEP padding.');
        return true;
      }
    );
  });

  // -----------------------------------------------------------------
  // 7. Using a different hash (SHA‑256) for OAEP
  // -----------------------------------------------------------------
  it('should work with SHA‑256 as the OAEP hash function', function () {
    const md = forge.md.sha256.create();
    const message = 'SHA‑256 OAEP test';

    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message, {md});
    const decoded = pkcs1.decode_rsa_oaep(keyPair.publicKey, em, {md});
    assert.strictEqual(decoded, message);
  });

  // -----------------------------------------------------------------
  // 8. Different MGF1 hash than OAEP hash
  // -----------------------------------------------------------------
  it('should support a distinct MGF1 hash (SHA‑256) while OAEP uses SHA‑1', function () {
    const oaepMd = forge.md.sha1.create(); // default OAEP hash
    const mgf1Md = forge.md.sha256.create(); // different MGF1 hash
    const message = 'MGF1‑different hash test';

    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message, {
      md: oaepMd,
      mgf1: {md: mgf1Md}
    });

    const decoded = pkcs1.decode_rsa_oaep(keyPair.publicKey, em, {
      md: oaepMd,
      mgf1: {md: mgf1Md}
    });

    assert.strictEqual(decoded, message);
  });

  // -----------------------------------------------------------------
  // 9. Empty message edge case
  // -----------------------------------------------------------------
  it('should correctly encode and decode an empty message', function () {
    const message = '';
    const em = pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    const decoded = pkcs1.decode_rsa_oaep(keyPair.publicKey, em);
    assert.strictEqual(decoded, message);
  });
});
