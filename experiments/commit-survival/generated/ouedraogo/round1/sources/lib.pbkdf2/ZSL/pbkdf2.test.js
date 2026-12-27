/**
 * pbkdf2.test.js
 *
 * Comprehensive tests for the PBKDF2 implementation in node‑forge.
 *
 * The tests cover:
 *   – synchronous usage (default SHA‑1, explicit hash strings, hash objects)
 *   – asynchronous usage (callback signatures)
 *   – error handling (unknown hash, derived‑key‑too‑long)
 *   – edge‑case handling (non‑multiple block size truncation)
 *
 * Run with Mocha:
 *   $ mocha pbkdf2.test.js
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');

// Force the pure‑JavaScript implementation so that the native `crypto.pbkdf2`
// path is not taken (the test expectations are based on Node's crypto module).
forge.options = forge.options || {};
forge.options.usePureJavaScript = true;

// Load the module under test **after** the option is set.
const pbkdf2 = require('node-forge/lib/pbkdf2');

/**
 * Helper: convert a binary‑encoded string (as returned by forge) to a hex string.
 * This makes assertions readable.
 */
function binToHex(bin) {
  return Buffer.from(bin, 'binary').toString('hex');
}

/**
 * Helper: compute the expected PBKDF2 value using Node's built‑in crypto module.
 * Returns a binary‑encoded string (same format as forge's output).
 */
function expectedPBKDF2(password, salt, iterations, dkLen, digest) {
  // Node's crypto works with Buffers; we need to feed binary strings as Buffers.
  const key = crypto.pbkdf2Sync(
    Buffer.from(password, 'binary'),
    Buffer.from(salt, 'binary'),
    iterations,
    dkLen,
    digest
  );
  return key.toString('binary');
}

/* -------------------------------------------------------------------------- */
/*  Test Suite                                                               */
/* -------------------------------------------------------------------------- */
describe('node-forge/lib/pbkdf2', function () {
  const password = 'password'; // binary‑encoded strings (ASCII works fine)
  const salt = 'salt';
  const iterations = 1000; // a reasonable non‑trivial count

  /* ---------------------------------------------------------------------- */
  it('should derive a key synchronously using the default SHA‑1', function () {
    const dkLen = 20; // SHA‑1 output length
    const derived = pbkdf2(password, salt, iterations, dkLen);
    const expected = expectedPBKDF2(password, salt, iterations, dkLen, 'sha1');
    assert.strictEqual(binToHex(derived), binToHex(expected));
  });

  /* ---------------------------------------------------------------------- */
  it('should derive a key synchronously using an explicit hash string (sha256)', function () {
    const dkLen = 32; // SHA‑256 output length
    const derived = pbkdf2(password, salt, iterations, dkLen, 'sha256');
    const expected = expectedPBKDF2(password, salt, iterations, dkLen, 'sha256');
    assert.strictEqual(binToHex(derived), binToHex(expected));
  });

  /* ---------------------------------------------------------------------- */
  it('should derive a key synchronously using a hash object (forge.md.sha256)', function () {
    const dkLen = 32;
    const mdObj = forge.md.sha256.create(); // hash object as accepted by the API
    const derived = pbkdf2(password, salt, iterations, dkLen, mdObj);
    const expected = expectedPBKDF2(password, salt, iterations, dkLen, 'sha256');
    assert.strictEqual(binToHex(derived), binToHex(expected));
  });

  /* ---------------------------------------------------------------------- */
  it('should throw when an unknown hash algorithm string is supplied', function () {
    assert.throws(() => {
      pbkdf2(password, salt, iterations, 20, 'not-a-hash');
    }, /Unknown hash algorithm/);
  });

  /* ---------------------------------------------------------------------- */
  it('should throw (or callback with error) if the derived‑key length is too large', function () {
    // Use SHA‑1 to obtain hLen = 20.
    const hLen = 20;
    const tooLarge = (0xFFFFFFFF * hLen) + 1; // just one byte over the limit

    // Synchronous version – should throw.
    assert.throws(() => {
      pbkdf2(password, salt, iterations, tooLarge);
    }, /Derived key is too long/);

    // Asynchronous version – should invoke the callback with an error.
    return new Promise((resolve, reject) => {
      pbkdf2(password, salt, iterations, tooLarge, (err, key) => {
        if (err) {
          assert.match(err.message, /Derived key is too long/);
          return resolve();
        }
        reject(new Error('Expected callback to receive an error'));
      });
    });
  });

  /* ---------------------------------------------------------------------- */
  it('should correctly truncate the final block when dkLen is not a multiple of hLen', function () {
    // For SHA‑1, hLen = 20. Choose dkLen = 30 → two blocks, but only first 10 bytes
    // of the second block should be kept.
    const dkLen = 30;
    const derived = pbkdf2(password, salt, iterations, dkLen, 'sha1');
    const expected = expectedPBKDF2(password, salt, iterations, dkLen, 'sha1');
    assert.strictEqual(binToHex(derived), binToHex(expected));
    // Ensure the length in bytes is exactly dkLen.
    assert.strictEqual(Buffer.from(derived, 'binary').length, dkLen);
  });

  /* ---------------------------------------------------------------------- */
  it('should work asynchronously with a callback (hash string provided)', function (done) {
    const dkLen = 24;
    pbkdf2(password, salt, iterations, dkLen, 'sha256', (err, key) => {
      try {
        assert.ifError(err);
        const expected = expectedPBKDF2(password, salt, iterations, dkLen, 'sha256');
        assert.strictEqual(binToHex(key), binToHex(expected));
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  /* ---------------------------------------------------------------------- */
  it('should accept the callback as the fifth argument when md is omitted', function (done) {
    const dkLen = 24;
    // md is omitted, the fifth argument is the callback.
    pbkdf2(password, salt, iterations, dkLen, (err, key) => {
      try {
        assert.ifError(err);
        const expected = expectedPBKDF2(password, salt, iterations, dkLen, 'sha1');
        assert.strictEqual(binToHex(key), binToHex(expected));
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  /* ---------------------------------------------------------------------- */
  it('asynchronous version should propagate errors from unknown hash algorithms', function (done) {
    pbkdf2(password, salt, iterations, 20, 'invalid-hash', (err, key) => {
      try {
        assert(err instanceof Error);
        assert.match(err.message, /Unknown hash algorithm/);
        assert.strictEqual(key, undefined);
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});
