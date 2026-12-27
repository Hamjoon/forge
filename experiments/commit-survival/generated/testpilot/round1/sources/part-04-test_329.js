let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[5].update', function(done) {
    // Grab the 6th random pool (index 5)
    const pool = node_forge.random.pools[5];

    // Helper to get the current messageLength without mutating the pool
    // (calling update with an empty string does not change the length)
    const baseMd = pool.update('', 'utf8');
    const baseLength = baseMd.messageLength;

    // Test with a UTF‑8 string containing a multibyte character.
    // 'é' is 2 bytes in UTF‑8.
    const msg = 'é';
    const expectedBytes = 2; // UTF‑8 byte length of 'é'

    // First update
    const mdAfterFirst = pool.update(msg, 'utf8');
    assert.strictEqual(
      mdAfterFirst.messageLength,
      baseLength + expectedBytes,
      'messageLength should increase by the UTF‑8 byte length after first update'
    );

    // Second update (cumulative)
    const mdAfterSecond = pool.update(msg, 'utf8');
    assert.strictEqual(
      mdAfterSecond.messageLength,
      baseLength + expectedBytes * 2,
      'messageLength should accumulate across multiple updates'
    );

    // Verify that the returned object is the same md instance each time
    assert.strictEqual(mdAfterFirst, mdAfterSecond, 'update should return the same md object');

    done();
  });
});