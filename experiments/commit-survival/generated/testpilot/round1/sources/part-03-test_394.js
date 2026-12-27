let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[22].update', function(done) {
    // Grab the pool and its internal MD state
    const pool = node_forge.random.pools[22];
    const md = pool.md;

    // Preserve the original state
    const originalMessageLength = md.messageLength;
    const originalFullMessageLength = md.fullMessageLength.slice(); // copy

    // Use a character that is multi‑byte in UTF‑8
    const testChar = 'é'; // U+00E9 -> 0xC3 0xA9 (2 bytes)
    const encoded = node_forge.util.encodeUtf8(testChar);
    const expectedByteLen = encoded.length; // should be 2

    // Call update with UTF‑8 encoding
    const returnedMd = pool.update(testChar, 'utf8');

    // Verify that the same MD object is returned
    assert.strictEqual(returnedMd, md, 'update should return the internal md object');

    // Verify that messageLength increased by the correct number of bytes
    assert.strictEqual(
      md.messageLength,
      originalMessageLength + expectedByteLen,
      'messageLength should be increased by the UTF‑8 byte length of the input'
    );

    // Compute expected fullMessageLength (64‑bit counter stored as two 32‑bit ints)
    // Assume fullMessageLength is an array of two 32‑bit words: [high, low]
    const lenArray = originalFullMessageLength.slice(); // copy
    // Add low word
    const lowIdx = lenArray.length - 1;
    const highIdx = lenArray.length - 2;
    let low = (lenArray[lowIdx] + expectedByteLen) >>> 0;
    let carry = low < (lenArray[lowIdx] >>> 0) ? 1 : 0; // overflow detection
    let high = ((lenArray[highIdx] || 0) + carry) >>> 0;

    // Verify the updated fullMessageLength
    assert.strictEqual(
      md.fullMessageLength[lowIdx],
      low,
      'low part of fullMessageLength should be updated correctly'
    );
    assert.strictEqual(
      md.fullMessageLength[highIdx],
      high,
      'high part of fullMessageLength should be updated correctly (carry handling)'
    );

    // Ensure the input buffer was compacted if needed (indirectly test that no error occurs)
    // No explicit assertion needed; just ensure the call completes.

    done();
  });
});