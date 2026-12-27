/**
 * Mocha tests for lib/pbkdf2.js (node-forge)
 *
 * These tests cover:
 *  - Synchronous and asynchronous usage
 *  - Default SHA‑1 PRF and custom hash algorithms
 *  - RFC 6070 reference vectors
 *  - Error handling (unknown hash, derived‑key‑too‑long)
 *  - Edge cases with callback as the only argument and with a pre‑created MD object
 *
 * Run with: `mocha pbkdf2.test.js`
 */

const assert = require('assert');
const forge = require('node-forge');
const pbkdf2 = require('node-forge/lib/pbkdf2');

// Helper: convert a hex string to a binary‑encoded string (forge’s output format)
function hexToBinary(hex) {
  return Buffer.from(hex, 'hex').toString('binary');
}

// Helper: compare binary strings via Buffer
function assertBinaryEqual(actual, expectedHex, msg) {
  const actualBuf = Buffer.from(actual, 'binary');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  assert.strictEqual(
    actualBuf.equals(expectedBuf),
    true,
    msg || `expected ${expectedHex}, got ${actualBuf.toString('hex')}`
  );
}

/**
 * RFC 6070 test vectors for PBKDF2‑HMAC‑SHA1
 *   (password, salt, iterations, dkLen, expectedHex)
 */
const rfc6070Vectors = [
  // Test 1
  {
    p: 'password',
    s: 'salt',
    c: 1,
    dkLen: 20,
    expected: '0c60c80f961f0e71f3a9b524af6012062fe037a6',
  },
  // Test 2
  {
    p: 'password',
    s: 'salt',
    c: 2,
    dkLen: 20,
    expected: 'ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957',
  },
  // Test 3
  {
    p: 'password',
    s: 'salt',
    c: 4096,
    dkLen: 20,
    expected: '4b007901b765489abead49d926f721d065a429c1',
  },
  // Test 4 (dkLen > hLen)
  {
    p: 'password',
    s: 'salt',
    c: 4096,
    dkLen: 25,
    expected: '3d2eec4fe41c849b80c8d83662c0e44a8b291a964cf2f07038',
  },
];

describe('node-forge/lib/pbkdf2 (pbkdf2)', function () {
  // -------------------------------------------------------------------------
  // 1. Synchronous implementation – default SHA‑1
  // -------------------------------------------------------------------------
  describe('Synchronous – default SHA‑1', function () {
    rfc6070Vectors.forEach((vec, idx) => {
      it(`matches RFC 6070 vector #${idx + 1}`, function () {
        const dk = pbkdf2(vec.p, vec.s, vec.c, vec.dkLen);
        assertBinaryEqual(dk, vec.expected, `Vector #${idx + 1} failed`);
      });
    });
  });

  // -------------------------------------------------------------------------
  // 2. Asynchronous implementation – default SHA‑1
  // -------------------------------------------------------------------------
  describe('Asynchronous – default SHA‑1', function () {
    rfc6070Vectors.forEach((vec, idx) => {
      it(`matches RFC 6070 vector #${idx + 1} (callback)`, function (done) {
        pbkdf2(vec.p, vec.s, vec.c, vec.dkLen, function (err, dk) {
          try {
            assert.ifError(err);
            assertBinaryEqual(dk, vec.expected, `Async vector #${idx + 1} failed`);
            done();
          } catch (e) {
            done(e);
          }
        });
      });
    });
  });

  // -------------------------------------------------------------------------
  // 3. Custom hash algorithm (SHA‑256) – compare against Node's crypto
  // -------------------------------------------------------------------------
  describe('Custom hash algorithm (SHA‑256)', function () {
    const crypto = require('crypto');

    // Small test vector – not from RFC, we generate expected using native crypto
    const p = 'secret';
    const s = 'NaCl';
    const c = 1000;
    const dkLen = 32; // 256‑bit key

    // Expected derived key using Node's crypto.pbkdf2Sync (binary → hex)
    const expectedHex = crypto
      .pbkdf2Sync(Buffer.from(p, 'binary'), Buffer.from(s, 'binary'), c, dkLen, 'sha256')
      .toString('hex');

    it('returns the same key as Node\'s crypto (sync)', function () {
      const dk = pbkdf2(p, s, c, dkLen, 'sha256');
      assertBinaryEqual(dk, expectedHex, 'SHA‑256 sync mismatch');
    });

    it('returns the same key as Node\'s crypto (async)', function (done) {
      pbkdf2(p, s, c, dkLen, 'sha256', function (err, dk) {
        try {
          assert.ifError(err);
          assertBinaryEqual(dk, expectedHex, 'SHA‑256 async mismatch');
          done();
        } catch (e) {
          done(e);
        }
      });
    });

    it('accepts a pre‑created MD object', function () {
      const md = forge.md.sha256.create();
      const dk = pbkdf2(p, s, c, dkLen, md);
      assertBinaryEqual(dk, expectedHex, 'SHA‑256 with MD object mismatch');
    });
  });

  // -------------------------------------------------------------------------
  // 4. Callback as the only argument (md omitted)
  // -------------------------------------------------------------------------
  describe('Callback as the only argument (md omitted)', function () {
    const p = 'password';
    const s = 'salt';
    const c = 1;
    const dkLen = 20;
    const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';

    it('interprets the function as the callback and uses default SHA‑1', function (done) {
      // Note: we pass `null` for md, then the callback as the 5th argument
      pbkdf2(p, s, c, dkLen, function (err, dk) {
        try {
          assert.ifError(err);
          assertBinaryEqual(dk, expectedHex, 'Callback‑only async mismatch');
          done();
        } catch (e) {
          done(e);
        }
      });
    });
  });

  // -------------------------------------------------------------------------
  // 5. Error handling – unknown hash algorithm
  // -------------------------------------------------------------------------
  describe('Error handling', function () {
    it('throws when an unknown hash algorithm string is supplied (sync)', function () {
      assert.throws(() => {
        pbkdf2('p', 's', 1, 20, 'nonexistent-hash');
      }, /Unknown hash algorithm/);
    });

    it('passes an error to the callback for unknown hash algorithm (async)', function (done) {
      pbkdf2('p', 's', 1, 20, 'nonexistent-hash', function (err, dk) {
        try {
          assert(err instanceof Error);
          assert.match(err.message, /Unknown hash algorithm/);
          assert.strictEqual(dk, undefined);
          done();
        } catch (e) {
          done(e);
        }
      });
    });

    // Derived key too long – use a small hash length to keep the number reasonable
    it('throws (or callbacks with) "Derived key is too long" when dkLen exceeds limit', function () {
      const md = forge.md.sha1.create(); // hLen = 20
      const maxLen = 0xFFFFFFFF * md.digestLength;
      const tooLong = maxLen + 1;

      // Synchronous version should throw
      assert.throws(() => {
        pbkdf2('p', 's', 1, tooLong, 'sha1');
      }, /Derived key is too long/);

      // Asynchronous version should callback with the same error
      pbkdf2('p', 's', 1, tooLong, 'sha1', function (err, dk) {
        assert(err instanceof Error);
        assert.match(err.message, /Derived key is too long/);
        assert.strictEqual(dk, undefined);
      });
    });
  });
});
