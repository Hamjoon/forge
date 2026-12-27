/**
 * Mocha test suite for the `pbkdf2` implementation in
 * `node-forge/lib/pbkdf2.js`.
 *
 * The tests cover:
 *  - Export verification and signature check
 *  - Basic synchronous usage (default SHA‑1)
 *  - Synchronous usage with a string algorithm identifier
 *  - Synchronous usage with a Forge MD object
 *  - Asynchronous (callback) usage
 *  - Edge‑case handling: unknown hash algorithm & overly large dkLen
 *
 * The test vectors are taken from RFC 6070 (SHA‑1) and from Node’s
 * built‑in `crypto.pbkdf2Sync` (SHA‑256) to guarantee correctness
 * independent of the native implementation path that Forge may take.
 *
 * Run with:  mocha pbkdf2.test.js
 */

const assert = require('assert');
const pbkdf2 = require('node-forge/lib/pbkdf2');
const forge = require('node-forge');
const crypto = require('crypto'); // used only for reference vectors

/**
 * Helper: convert a binary‑encoded string (Forge’s output) to a hex string.
 * @param {string} bin - binary‑encoded string
 * @returns {string} hex representation
 */
function binToHex(bin) {
  return Buffer.from(bin, 'binary').toString('hex');
}

/**
 * Helper: generate a reference key using Node’s native crypto module.
 * This is useful for algorithms that Forge supports but for which we do
 * not have a hard‑coded RFC vector.
 *
 * @param {string} password - binary string
 * @param {string} salt - binary string
 * @param {number} iterations
 * @param {number} dkLen
 * @param {string} digest - e.g. 'sha256'
 * @returns {string} binary‑encoded derived key
 */
function nativePbkdf2(password, salt, iterations, dkLen, digest) {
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
/* 1. Exported function verification                                            */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 module export', function () {
  it('should export a function', function () {
    assert.strictEqual(typeof pbkdf2, 'function');
  });

  it('should have the expected signature (5 or 6 parameters)', function () {
    // The function can be called with 5 args (sync) or 6 args (async)
    assert.ok(pbkdf2.length === 5 || pbkdf2.length === 6);
  });
});

/* -------------------------------------------------------------------------- */
/* 2. Basic synchronous usage – default SHA‑1 (RFC 6070 test vector)          */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 synchronous – default SHA-1', function () {
  // RFC 6070 Test Vector #1
  // P = "password", S = "salt", c = 1, dkLen = 20
  const password = 'password';
  const salt = 'salt';
  const iterations = 1;
  const dkLen = 20;
  const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';

  it('should derive the correct key (binary output)', function () {
    const derived = pbkdf2(password, salt, iterations, dkLen);
    assert.strictEqual(typeof derived, 'string');
    assert.strictEqual(binToHex(derived), expectedHex);
  });
});

/* -------------------------------------------------------------------------- */
/* 3. Synchronous usage with explicit hash algorithm (string identifier)     */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 synchronous – explicit hash algorithm (string)', function () {
  // Use SHA‑256 and compare against Node's native implementation.
  const password = 'password';
  const salt = 'salt';
  const iterations = 1000;
  const dkLen = 32; // 256‑bit
  const md = 'sha256';

  it('should match Node\'s crypto.pbkdf2Sync result', function () {
    const derivedForge = pbkdf2(password, salt, iterations, dkLen, md);
    const derivedNode = nativePbkdf2(password, salt, iterations, dkLen, md);
    assert.strictEqual(binToHex(derivedForge), binToHex(derivedNode));
  });
});

/* -------------------------------------------------------------------------- */
/* 4. Synchronous usage with a Forge MD object                                 */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 synchronous – Forge MD object', function () {
  const password = 'password';
  const salt = 'salt';
  const iterations = 2;
  const dkLen = 20;
  const mdObj = forge.md.sha1.create(); // MD object

  it('should correctly process a Forge MD object', function () {
    const derived = pbkdf2(password, salt, iterations, dkLen, mdObj);
    // Verify against native implementation (SHA‑1)
    const derivedNode = nativePbkdf2(password, salt, iterations, dkLen, 'sha1');
    assert.strictEqual(binToHex(derived), binToHex(derivedNode));
  });
});

/* -------------------------------------------------------------------------- */
/* 5. Asynchronous usage (callback)                                            */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 asynchronous (callback) version', function () {
  // Same vector as test #2 (SHA‑256)
  const password = 'password';
  const salt = 'salt';
  const iterations = 1000;
  const dkLen = 32;
  const md = 'sha256';

  it('should invoke callback with the correct derived key', function (done) {
    pbkdf2(password, salt, iterations, dkLen, md, function (err, derived) {
      try {
        assert.ifError(err);
        const derivedNode = nativePbkdf2(password, salt, iterations, dkLen, md);
        assert.strictEqual(binToHex(derived), binToHex(derivedNode));
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 6. Edge‑case: unknown hash algorithm                                         */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 error handling – unknown hash algorithm', function () {
  const password = 'pw';
  const salt = 's';
  const iterations = 1;
  const dkLen = 20;
  const unknownMd = 'sha999';

  it('should throw an Error when an unknown algorithm string is supplied', function () {
    assert.throws(() => {
      pbkdf2(password, salt, iterations, dkLen, unknownMd);
    }, /Unknown hash algorithm/);
  });

  it('should invoke callback with an Error for the same situation', function (done) {
    pbkdf2(password, salt, iterations, dkLen, unknownMd, function (err, derived) {
      try {
        assert(err instanceof Error);
        assert.match(err.message, /Unknown hash algorithm/);
        assert.strictEqual(derived, undefined);
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 7. Edge‑case: derived‑key length too large                                    */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 error handling – derived key length too long', function () {
  const password = 'pw';
  const salt = 's';
  const iterations = 1;
  // hLen for SHA‑1 = 20, so (0xFFFFFFFF * 20) + 1 exceeds the spec limit.
  const dkLenTooLarge = (0xFFFFFFFF * 20) + 1;

  it('should throw an Error synchronously for an oversized dkLen', function () {
    assert.throws(() => {
      pbkdf2(password, salt, iterations, dkLenTooLarge);
    }, /Derived key is too long/);
  });

  it('should invoke callback with an Error for the same oversized dkLen', function (done) {
    pbkdf2(password, salt, iterations, dkLenTooLarge, null, function (err, derived) {
      try {
        assert(err instanceof Error);
        assert.match(err.message, /Derived key is too long/);
        assert.strictEqual(derived, undefined);
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 8. Edge‑case: empty password or salt (should still work)                    */
/* -------------------------------------------------------------------------- */
describe('pbkdf2 with empty password or salt', function () {
  const iterations = 1;
  const dkLen = 20;
  const md = 'sha1';

  it('should handle an empty password', function () {
    const derived = pbkdf2('', 'salt', iterations, dkLen, md);
    const reference = nativePbkdf2('', 'salt', iterations, dkLen, md);
    assert.strictEqual(binToHex(derived), binToHex(reference));
  });

  it('should handle an empty salt', function () {
    const derived = pbkdf2('password', '', iterations, dkLen, md);
    const reference = nativePbkdf2('password', '', iterations, dkLen, md);
    assert.strictEqual(binToHex(derived), binToHex(reference));
  });
});
