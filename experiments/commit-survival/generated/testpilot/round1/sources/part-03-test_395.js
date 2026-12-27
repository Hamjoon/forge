let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[22].update', function (done) {
    // Create a fresh random instance – this gives us access to the internal pools.
    const random = forge.random.createInstance();

    // Grab the pool and its internal MD state
    const pool = random.pools[22];
    // In some versions the MD object is stored under `md`; guard against it being missing.
    const md = pool.md;
    assert.ok(md, 'MD object should exist on the pool');

    // Preserve the original state
    const originalMessageLength = md.messageLength;
    const originalFullMessageLength = md.fullMessageLength
      ? md.fullMessageLength.slice()
      : null; // may be undefined in some builds

    // Use a character that is multi‑byte in UTF‑8
    const testChar = 'é'; // U+00E9 -> 0xC3 0xA9 (2 bytes)
    const encoded = forge.util.encodeUtf8(testChar);
    const expectedByteLen = encoded.length; // should be 2

    // Call update with UTF‑8 encoding
    const returnedMd = pool.update(testChar, 'utf8');

    // Verify that the same MD object is returned
    assert.strictEqual(
      returnedMd,
      md,
      'update should return the internal md object'
    );

    // Verify that messageLength increased by the correct number of bytes
    assert.strictEqual(
      md.messageLength,
      originalMessageLength + expectedByteLen,
      'messageLength should be increased by the UTF‑8 byte length of the input'
    );

    // If the 64‑bit counter exists, verify it was updated correctly.
    if (originalFullMessageLength) {
      // Assume fullMessageLength is an array of two 32‑bit words: [high, low]
      const lowIdx = originalFullMessageLength.length - 1;
      const highIdx = originalFullMessageLength.length - 2;

      // Compute expected low word and carry
      const lowBefore = originalFullMessageLength[lowIdx] >>> 0;
      const lowAfter = (lowBefore + expectedByteLen) >>> 0;
      const carry = lowAfter < lowBefore ? 1 : 0;

      // Compute expected high word
      const highBefore = (originalFullMessageLength[highIdx] || 0) >>> 0;
      const highAfter = (highBefore + carry) >>> 0;

      // Verify the updated fullMessageLength
      assert.strictEqual(
        md.fullMessageLength[lowIdx] >>> 0,
        lowAfter,
        'low part of fullMessageLength should be updated correctly'
      );
      assert.strictEqual(
        md.fullMessageLength[highIdx] >>> 0,
        highAfter,
        'high part of fullMessageLength should be updated correctly (carry handling)'
      );
    }

    // Ensure the call completes without throwing.
    done();
  });
});