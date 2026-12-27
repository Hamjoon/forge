let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[7].update', function (done) {
    // Grab the 8th entropy pool (index 7)
    const pool = node_forge.random.pools[7];

    // Helper to get the current message length (may be undefined on first use)
    const getMsgLen = () => (pool.md && typeof pool.md.messageLength === 'number')
      ? pool.md.messageLength
      : 0;

    // -----------------------------------------------------------------
    // 1. Simple UTF‑8 update
    // -----------------------------------------------------------------
    const beforeLen1 = getMsgLen();               // length before the update
    const ret1 = pool.update('abc', 'utf8');      // perform the update
    const afterLen1 = getMsgLen();                // length after the update

    // 'abc' is 3 bytes in UTF‑8
    assert.strictEqual(afterLen1 - beforeLen1, 3,
      'UTF‑8 length should be added');
    // The function should return the same md object
    assert.strictEqual(ret1, pool.md,
      'update should return the md object');

    // -----------------------------------------------------------------
    // 2. Non‑UTF‑8 update (raw string length)
    // -----------------------------------------------------------------
    const beforeLen2 = getMsgLen();
    // The character 'é' is 1 code unit in JS strings but 2 bytes in UTF‑8.
    // Without specifying 'utf8', the function should treat it as a single byte.
    const ret2 = pool.update('é'); // no encoding argument
    const afterLen2 = getMsgLen();

    assert.strictEqual(afterLen2 - beforeLen2, 1,
      'Raw string length should be added');
    assert.strictEqual(ret2, pool.md,
      'update should still return the md object');

    // -----------------------------------------------------------------
    // 3. Verify that a large amount of data triggers buffer compaction.
    //    We only need to ensure that many updates do not throw and that the
    //    message length accumulates correctly.
    // -----------------------------------------------------------------
    const largeChunk = 'x'.repeat(3000); // > 2 KB
    const beforeLen3 = getMsgLen();
    const ret3 = pool.update(largeChunk);
    const afterLen3 = getMsgLen();

    assert.strictEqual(afterLen3 - beforeLen3, largeChunk.length,
      'Large chunk length should be added correctly');
    assert.strictEqual(ret3, pool.md,
      'update should still return the md object');

    done();
  });
});