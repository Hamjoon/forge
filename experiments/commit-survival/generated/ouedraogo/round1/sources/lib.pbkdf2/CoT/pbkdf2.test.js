/**
 * Mocha test suite for the `pbkdf2` module (node‑forge/lib/pbkdf2.js)
 *
 * The tests cover:
 *  1. Exported function signature extraction
 *  2. Basic functional verification against known test vectors
 *  3. Edge‑case handling (invalid hash, overly large dkLen, callback shuffling)
 *  4. Asynchronous version correctness
 *  5. Use of the pure‑JavaScript implementation (forcing it via forge options)
 */

const assert = require('assert');
const forge = require('node-forge');
const pbkdf2 = require('node-forge/lib/pbkdf2');

// -----------------------------------------------------------------------------
// 1. Exported function list (extracted from the source)
// -----------------------------------------------------------------------------
/*
 * Exported: pbkdf2(p, s, c, dkLen, [md], [callback])
 *
 *   p      – password as a binary‑encoded string (bytes)
 *   s      – salt as a binary‑encoded string (bytes)
 *   c      – iteration count (positive integer)
 *   dkLen  – desired key length in bytes
 *   md     – optional message‑digest identifier (string) or forge.md object
 *   callback – optional function(err, derivedKey) for async operation
 *
 * Returns:
 *   - If callback is omitted: binary‑encoded derived key (string)
 *   - If callback is provided: result is delivered via the callback
 */

describe('pbkdf2 module', function () {
  // -------------------------------------------------------------------------
  // Helper utilities
  // -------------------------------------------------------------------------
  const hexToBytes = forge.util.hexToBytes;
  const bytesToHex = forge.util.bytesToHex;

  // Known test vector from RFC 6070
  // password = "password"
  // salt = "salt"
  // c = 1
  // dkLen = 20
  // hash = SHA‑1
  // derived key (hex) = 0c60c80f961f0e71f3a9b524af6012062fe037a6
  const vector = {
    password: 'password',
    salt: 'salt',
    iterations: 1,
    dkLen: 20,
    hash: 'sha1',
    dkHex: '0c60c80f961f0e71f3a9b524af6012062fe037a6'
  };

  // Convert the plain strings to binary‑encoded strings expected by the API
  function toBinary(str) {
    // forge treats ordinary JS strings as binary (one byte per char)
    return str;
  }

  // -------------------------------------------------------------------------
  // 2. Basic synchronous functionality
  // -------------------------------------------------------------------------
  it('should derive the correct key using default SHA‑1 (synchronous)', function () {
    const derived = pbkdf2(
      toBinary(vector.password),
      toBinary(vector.salt),
      vector.iterations,
      vector.dkLen
    );
    assert.strictEqual(bytesToHex(derived), vector.dkHex);
  });

  it('should derive the correct key when hash algorithm is passed as a string', function () {
    const derived = pbkdf2(
      toBinary(vector.password),
      toBinary(vector.salt),
      vector.iterations,
      vector.dkLen,
      vector.hash
    );
    assert.strictEqual(bytesToHex(derived), vector.dkHex);
  });

  it('should derive the correct key when hash algorithm is passed as a forge md object', function () {
    const mdObj = forge.md.sha1.create(); // object form
    const derived = pbkdf2(
      toBinary(vector.password),
      toBinary(vector.salt),
      vector.iterations,
      vector.dkLen,
      mdObj
    );
    assert.strictEqual(bytesToHex(derived), vector.dkHex);
  });

  // -------------------------------------------------------------------------
  // 3. Edge‑case & exception handling
  // -------------------------------------------------------------------------
  it('should throw an error for an unknown hash algorithm string', function () {
    assert.throws(() => {
      pbkdf2(
        toBinary('pwd'),
        toBinary('salt'),
        1,
        20,
        'not-a-hash'
      );
    }, /Unknown hash algorithm/);
  });

  it('should throw (or callback with) an error when derived key length is too large', function () {
    const md = forge.md.sha1.create();
    const hLen = md.digestLength; // 20 for SHA‑1
    const tooLarge = (0xFFFFFFFF * hLen) + 1; // one byte over the limit

    // Synchronous version – should throw
    assert.throws(() => {
      pbkdf2('p', 's', 1, tooLarge, 'sha1');
    }, /Derived key is too long/);

    // Asynchronous version – callback receives the error
    pbkdf2('p', 's', 1, tooLarge, 'sha1', (err, key) => {
      assert(err instanceof Error);
      assert.match(err.message, /Derived key is too long/);
      assert.strictEqual(key, undefined);
    });
  });

  it('should treat a function passed as the fifth argument as the callback', function (done) {
    // Here we omit the md argument, passing the callback in its place.
    pbkdf2(
      toBinary(vector.password),
      toBinary(vector.salt),
      vector.iterations,
      vector.dkLen,
      function (err, derived) {
        assert.ifError(err);
        assert.strictEqual(bytesToHex(derived), vector.dkHex);
        done();
      }
    );
  });

  // -------------------------------------------------------------------------
  // 4. Asynchronous version correctness
  // -------------------------------------------------------------------------
  it('should derive the same key asynchronously (callback style)', function (done) {
    pbkdf2(
      toBinary(vector.password),
      toBinary(vector.salt),
      vector.iterations,
      vector.dkLen,
      vector.hash,
      (err, derived) => {
        assert.ifError(err);
        assert.strictEqual(bytesToHex(derived), vector.dkHex);
        done();
      }
    );
  });

  // -------------------------------------------------------------------------
  // 5. Force pure‑JavaScript implementation (override node native path)
  // -------------------------------------------------------------------------
  it('should produce the correct result when the native crypto path is disabled', function () {
    // Save original option and restore later
    const originalUsePure = forge.options.usePureJavaScript;
    forge.options.usePureJavaScript = true; // force pure‑JS fallback

    try {
      const derived = pbkdf2(
        toBinary(vector.password),
        toBinary(vector.salt),
        vector.iterations,
        vector.dkLen,
        vector.hash
      );
      assert.strictEqual(bytesToHex(derived), vector.dkHex);
    } finally {
      // Restore original configuration
      forge.options.usePureJavaScript = originalUsePure;
    }
  });

  // -------------------------------------------------------------------------
  // Additional sanity checks
  // -------------------------------------------------------------------------
  it('should work with a higher iteration count (e.g., 2) and SHA‑256', function () {
    const password = 'password';
    const salt = 'salt';
    const iterations = 2;
    const dkLen = 32; // 256‑bit key
    const hash = 'sha256';
    // Expected value calculated with an external reference (RFC 6070 extended):
    // PBKDF2‑HMAC‑SHA256("password", "salt", 2, 32) =
    // ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43
    const expectedHex = 'ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43';

    const derived = pbkdf2(
      toBinary(password),
      toBinary(salt),
      iterations,
      dkLen,
      hash
    );
    assert.strictEqual(bytesToHex(derived), expectedHex);
  });
});
