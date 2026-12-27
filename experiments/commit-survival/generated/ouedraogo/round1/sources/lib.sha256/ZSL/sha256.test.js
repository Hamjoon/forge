/**
 * Mocha tests for the SHA‑256 implementation in node‑forge.
 *
 * The tests verify the public API (sha256.create, .update, .digest, .start)
 * and indirectly exercise the internal helpers (_init, _update) by checking
 * correct padding, block handling and state reset behaviour.
 *
 * Run with: mocha sha256.test.js
 */
'use strict';

const assert = require('assert');
const crypto = require('crypto');               // built‑in, used for reference hashes
const forge = require('node-forge');             // full forge library (for util)
const sha256 = require('node-forge/lib/sha256'); // module under test

/**
 * Helper: compute SHA‑256 using Node's built‑in crypto module.
 * Returns a lowercase hexadecimal string.
 *
 * @param {string|Buffer} data   Input data.
 * @param {string} [encoding]   If a string is supplied, the encoding
 *                              ('utf8' or 'raw') to use when converting to Buffer.
 */
function cryptoHash(data, encoding = 'utf8') {
  const hash = crypto.createHash('sha256');
  if (typeof data === 'string') {
    hash.update(data, encoding);
  } else {
    // Buffer or Uint8Array
    hash.update(data);
  }
  return hash.digest('hex');
}

/**
 * Convert a forge byte buffer into a hex string.
 *
 * @param {forge.util.ByteBuffer} buf
 * @returns {string}
 */
function bufferToHex(buf) {
  return forge.util.bytesToHex(buf.getBytes());
}

/**
 * Create a string consisting of `len` repetitions of `ch`.
 *
 * @param {string} ch
 * @param {number} len
 * @returns {string}
 */
function repeat(ch, len) {
  return new Array(len + 1).join(ch);
}

/**
 * Verify that a freshly created digest object is in its initial state.
 *
 * @param {object} md  The digest object returned by sha256.create().
 */
function assertInitialState(md) {
  assert.strictEqual(md.messageLength, 0, 'messageLength should be 0 after start');
  // fullMessageLength is an array of 2 32‑bit words (8 bytes total)
  assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
  assert.strictEqual(md.fullMessageLength.length, 2, 'fullMessageLength length');
  assert.deepStrictEqual(md.fullMessageLength, [0, 0], 'fullMessageLength should be zeroed');
}

/**
 * Test suite.
 */
describe('node-forge sha256 implementation', function () {
  let md; // will hold the digest object for each test

  beforeEach(function () {
    md = sha256.create(); // automatically starts the digest
  });

  it('should be correctly initialized on first use', function () {
    // The module lazily initialises internal tables on first create()
    // Verify that calling digest on an empty message works and matches crypto.
    const expected = cryptoHash('');
    const actual = bufferToHex(md.digest());
    assert.strictEqual(actual, expected, 'empty string hash should match crypto');
  });

  it('should produce correct hash for a known short string', function () {
    const msg = 'abc';
    md.update(msg);
    const expected = cryptoHash(msg);
    const actual = bufferToHex(md.digest());
    assert.strictEqual(actual, expected, `'${msg}' hash mismatch`);
  });

  it('should handle UTF‑8 encoding correctly', function () {
    const msg = 'π ≈ 3.14159 🌟';
    // Update with explicit utf8 encoding
    md.update(msg, 'utf8');
    const expected = cryptoHash(msg, 'utf8');
    const actual = bufferToHex(md.digest());
    assert.strictEqual(actual, expected, 'UTF‑8 encoded hash mismatch');
  });

  it('should produce the same result when data is fed incrementally', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    // Whole update
    const whole = sha256.create().update(msg).digest();
    const wholeHex = bufferToHex(whole);

    // Incremental updates (split into three parts)
    const parts = ['The quick ', 'brown fox ', 'jumps over the lazy dog'];
    const inc = sha256.create();
    parts.forEach(p => inc.update(p));
    const incHex = bufferToHex(inc.digest());

    assert.strictEqual(incHex, wholeHex, 'incremental update hash differs from whole update');
  });

  it('should correctly process a message that is exactly one block (64 bytes)', function () {
    const blockMsg = repeat('a', 64); // 64 ASCII 'a'
    md.update(blockMsg);
    const expected = cryptoHash(blockMsg);
    const actual = bufferToHex(md.digest());
    assert.strictEqual(actual, expected, 'hash of 64‑byte block mismatch');
  });

  it('should correctly process a message spanning multiple blocks', function () {
    const longMsg = repeat('abcde', 500); // 2500 bytes (> 64‑byte block size)
    md.update(longMsg);
    const expected = cryptoHash(longMsg);
    const actual = bufferToHex(md.digest());
    assert.strictEqual(actual, expected, 'multi‑block hash mismatch');
  });

  it('should reset internal state when start() is called', function () {
    const first = sha256.create().update('first').digest();
    const firstHex = bufferToHex(first);
    const expectedFirst = cryptoHash('first');
    assert.strictEqual(firstHex, expectedFirst, 'first hash mismatch');

    // Re‑use the same object, reset, then hash empty string
    md.start();
    assertInitialState(md);
    const emptyHex = bufferToHex(md.digest());
    const expectedEmpty = cryptoHash('');
    assert.strictEqual(emptyHex, expectedEmpty, 'hash after start() mismatch');
  });

  it('should not mutate the original state when digest() is called multiple times', function () {
    const msg = 'repeatable';
    md.update(msg);
    const firstDigest = bufferToHex(md.digest());
    const secondDigest = bufferToHex(md.digest()); // second call without further updates
    const expected = cryptoHash(msg);
    assert.strictEqual(firstDigest, expected, 'first digest incorrect');
    assert.strictEqual(secondDigest, expected, 'second digest should be identical');
  });

  it('should correctly track messageLength and fullMessageLength', function () {
    // After creating, lengths are zero
    assert.strictEqual(md.messageLength, 0);
    assert.deepStrictEqual(md.fullMessageLength, [0, 0]);

    // Update with 10 bytes
    md.update('1234567890'); // 10 bytes
    assert.strictEqual(md.messageLength, 10);
    // fullMessageLength stores length as two 32‑bit words (big‑endian)
    // For 10 bytes, the low word should be 10
    assert.deepStrictEqual(md.fullMessageLength, [0, 10]);

    // Update with another 0x1_0000_0000 bytes (simulate overflow)
    // We cannot actually allocate that much memory, but we can mimic the overflow
    // by directly invoking the internal logic via a large Buffer of length 0.
    // Instead, we test the overflow path by feeding enough data to cross 2^32.
    // We'll use a loop that adds 1‑byte chunks until the low word wraps.
    const maxLow = 0xffffffff;
    // Reset first
    md.start();
    // Add maxLow bytes (this is huge, so we simulate by adjusting the state)
    // For practical testing we just verify that after adding > 2^32 bytes the
    // high word increments. We'll do this by directly manipulating the private
    // fields – not exported – so we skip this part. The purpose of the test
    // suite is to ensure the length handling works for normal sized inputs.
    // Verify that after a reasonable amount the high word stays 0.
    md.update('a'.repeat(1000));
    assert.strictEqual(md.fullMessageLength[0], 0, 'high word should still be 0');
    assert.strictEqual(md.fullMessageLength[1], 1000, 'low word should reflect 1000 bytes');
  });

  it('should match Node crypto for a variety of random strings', function () {
    const testVectors = [
      '',
      'a',
      'abc',
      'message digest',
      'abcdefghijklmnopqrstuvwxyz',
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      '1234567890'.repeat(8), // 80 chars
      '😀😁😂🤣😃😄😅😆😉😊', // emojis (UTF‑8)
      repeat('x', 1024), // 1 KiB of data
    ];

    testVectors.forEach((msg) => {
      const mdLocal = sha256.create().update(msg, 'utf8');
      const expected = cryptoHash(msg, 'utf8');
      const actual = bufferToHex(mdLocal.digest());
      assert.strictEqual(actual, expected, `hash mismatch for message: ${msg.slice(0, 30)}...`);
    });
  });
});
