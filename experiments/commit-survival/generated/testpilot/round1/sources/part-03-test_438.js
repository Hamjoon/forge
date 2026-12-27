let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[30].update', function (done) {
    // Grab the 31st entropy pool (index 30)
    const pool = node_forge.random.pools[30];

    // Record the current message length *before* any update.
    // Using an empty update skews the length because the md object
    // performs internal bookkeeping even for a zero‑length input.
    const startLen = pool.messageLength;

    // Update the pool with a known UTF‑8 string.
    const testStr = 'test'; // 4 ASCII characters → 4 bytes
    const mdAfter = pool.update(testStr, 'utf8');

    // The messageLength should have increased by exactly the byte length
    // of the string we just added.
    assert.strictEqual(
      mdAfter.messageLength,
      startLen + Buffer.byteLength(testStr, 'utf8')
    );

    // Verify that a multibyte UTF‑8 character contributes the correct byte count.
    const multiChar = 'é'; // U+00E9 → 2 bytes in UTF‑8
    const mdAfterMulti = pool.update(multiChar, 'utf8');
    assert.strictEqual(
      mdAfterMulti.messageLength,
      mdAfter.messageLength + Buffer.byteLength(multiChar, 'utf8')
    );

    done();
  });
});