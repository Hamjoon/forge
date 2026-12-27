/**
 * Mocha test suite for the SHA‑256 implementation in node‑forge
 * (lib/sha256.js).
 *
 * The tests cover:
 *   • Correctness against known test vectors.
 *   • Multi‑block handling and incremental updates.
 *   • UTF‑8 encoding support.
 *   • Internal message‑length bookkeeping.
 *   • Idempotence of .digest().
 *   • Reset behaviour via .start().
 *   • Basic error handling for invalid inputs.
 *
 * The module is imported directly from its source file:
 *   const sha256 = require('node-forge/lib/sha256');
 *   const forge  = require('node-forge');
 *
 * All assertions use Node's built‑in `assert` module.
 */

const assert   = require('assert');
const crypto   = require('crypto');               // reference implementation
const forge    = require('node-forge');
const sha256   = require('node-forge/lib/sha256');

describe('node‑forge SHA‑256 implementation', function () {
  /**
   * Helper – returns a hex string from a forge ByteStringBuffer.
   */
  function bufToHex(buf) {
    return forge.util.bytesToHex(buf.getBytes());
  }

  /**
   * Helper – compute reference SHA‑256 using Node's crypto module.
   */
  function referenceHash(input, encoding = 'utf8') {
    return crypto.createHash('sha256')
                 .update(input, encoding)
                 .digest('hex');
  }

  /**
   * 1. Known test vectors (empty string, "abc").
   */
  describe('Known test vectors', function () {
    it('should hash the empty string correctly', function () {
      const md = sha256.create();
      const digest = md.digest();
      const expected = referenceHash('');
      assert.strictEqual(bufToHex(digest), expected);
    });

    it('should hash "abc" correctly', function () {
      const md = sha256.create();
      md.update('abc');
      const digest = md.digest();
      const expected = referenceHash('abc');
      assert.strictEqual(bufToHex(digest), expected);
    });
  });

  /**
   * 2. Multi‑block handling (message longer than 64 bytes).
   */
  describe('Multi‑block messages', function () {
    it('should hash a long repetitive string (> 1 block)', function () {
      const longMsg = 'a'.repeat(1000); // 1000 bytes → 15+ blocks
      const md = sha256.create();
      md.update(longMsg);
      const digest = md.digest();

      const expected = referenceHash(longMsg);
      assert.strictEqual(bufToHex(digest), expected);
    });

    it('should produce the same hash when data is fed in parts', function () {
      const msg = 'The quick brown fox jumps over the lazy dog';
      const parts = ['The quick ', 'brown fox ', 'jumps over ', 'the lazy dog'];
      const md = sha256.create();
      parts.forEach(p => md.update(p));
      const digest = md.digest();

      const expected = referenceHash(msg);
      assert.strictEqual(bufToHex(digest), expected);
    });
  });

  /**
   * 3. UTF‑8 encoding support.
   */
  describe('UTF‑8 handling', function () {
    const unicodeStr = '✓ à la mode 🌟';
    it('should correctly hash UTF‑8 strings when encoding is specified', function () {
      const md = sha256.create();
      md.update(unicodeStr, 'utf8');
      const digest = md.digest();

      const expected = referenceHash(unicodeStr, 'utf8');
      assert.strictEqual(bufToHex(digest), expected);
    });

    it('should treat raw bytes unchanged when no encoding is given', function () {
      // Convert a UTF‑8 string to raw bytes using forge, then feed as raw.
      const rawBytes = forge.util.encodeUtf8(unicodeStr);
      const md = sha256.create();
      md.update(rawBytes); // no encoding → raw
      const digest = md.digest();

      // Reference: hash the raw UTF‑8 byte sequence.
      const expected = crypto.createHash('sha256')
                             .update(Buffer.from(rawBytes, 'binary'))
                             .digest('hex');
      assert.strictEqual(bufToHex(digest), expected);
    });
  });

  /**
   * 4. Internal bookkeeping (messageLength & fullMessageLength).
   */
  describe('Internal state bookkeeping', function () {
    it('should correctly track messageLength after updates', function () {
      const md = sha256.create();
      assert.strictEqual(md.messageLength, 0);
      md.update('hello'); // 5 bytes
      assert.strictEqual(md.messageLength, 5);
      md.update('world!'); // 6 bytes
      assert.strictEqual(md.messageLength, 11);
    });

    it('should correctly compute fullMessageLength (64‑bit) for large inputs', function () {
      const md = sha256.create();
      const bigChunk = Buffer.alloc(0x1_0000, 'a'); // 65536 bytes (> 2^16)
      md.update(bigChunk);
      // fullMessageLength is an array of 2 32‑bit words (since messageLengthSize = 8)
      const [high, low] = md.fullMessageLength;
      const combined = (high * 0x1_0000_0000) + low;
      assert.strictEqual(combined, bigChunk.length);
    });
  });

  /**
   * 5. Idempotence of .digest() and state reset via .start().
   */
  describe('Digest idempotence and reset', function () {
    it('calling .digest() twice should return the same hash and not mutate state', function () {
      const md = sha256.create();
      md.update('repeatable');
      const first = bufToHex(md.digest());
      const second = bufToHex(md.digest()); // second call on same instance
      assert.strictEqual(first, second);
    });

    it('calling .start() should reset internal state to initial values', function () {
      const md = sha256.create();
      md.update('some data');
      const before = bufToHex(md.digest());

      md.start(); // reset
      const after = bufToHex(md.digest()); // hash of empty string

      const expectedEmpty = referenceHash('');
      assert.notStrictEqual(before, after);
      assert.strictEqual(after, expectedEmpty);
    });
  });

  /**
   * 6. Error handling – invalid inputs.
   */
  describe('Error handling', function () {
    it('should throw when update is called with null/undefined', function () {
      const md = sha256.create();
      assert.throws(() => md.update(null), TypeError);
      assert.throws(() => md.update(undefined), TypeError);
    });

    it('should throw when update is called with a non‑string, non‑buffer object', function () {
      const md = sha256.create();
      assert.throws(() => md.update({ foo: 'bar' }), TypeError);
    });
  });

  /**
   * 7. Internal functions indirectly exercised.
   *
   *  • `_init` is exercised the first time `sha256.create()` is called.
   *    We verify that the padding string is correctly initialised by
   *    checking that a message whose length is exactly 56 bytes
   *    receives an extra full block of padding (i.e. the hash matches
   *    the reference implementation).
   *
   *  • `_update` is exercised via `.update()` and `.digest()`.  The
   *    multi‑part test above ensures that the internal word expansion
   *    works for all 64 rounds.
   */
  describe('Internal functions via public API', function () {
    it('should handle a message of length 56 bytes (edge of padding logic)', function () {
      // 56‑byte message: 'a' repeated 56 times.
      const msg = 'a'.repeat(56);
      const md = sha256.create();
      md.update(msg);
      const digest = md.digest();
      const expected = referenceHash(msg);
      assert.strictEqual(bufToHex(digest), expected);
    });
  });
});
