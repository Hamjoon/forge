let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[7].update', function(done) {
    // Grab the 8th entropy pool (index 7)
    const pool = node_forge.random.pools[7];

    // Ensure we start from a known state
    const md = pool.md;
    // Reset message length counters for a clean test run
    md.messageLength = 0;
    md.fullMessageLength = [0, 0];

    // 1. Simple UTF‑8 update
    const beforeLen1 = md.messageLength;
    const ret1 = pool.update('abc', 'utf8');
    const afterLen1 = md.messageLength;
    // 'abc' is 3 bytes in UTF‑8
    assert.strictEqual(afterLen1, beforeLen1 + 3, 'UTF‑8 length should be added');
    // The function should return the same md object
    assert.strictEqual(ret1, md, 'update should return the md object');

    // 2. Non‑UTF‑8 update (raw string length)
    const beforeLen2 = md.messageLength;
    // The character 'é' is 1 code unit in JS strings but 2 bytes in UTF‑8.
    // Without specifying 'utf8', the function should treat it as a single byte.
    const ret2 = pool.update('é'); // no encoding argument
    const afterLen2 = md.messageLength;
    assert.strictEqual(afterLen2, beforeLen2 + 1, 'Raw string length should be added');
    assert.strictEqual(ret2, md, 'update should still return the md object');

    // 3. Verify that a large amount of data triggers buffer compaction.
    // We cannot directly inspect the internal buffer, but we can ensure that
    // calling update many times does not throw and that the message length
    // accumulates correctly.
    const largeChunk = 'x'.repeat(3000); // > 2 KB
    const beforeLen3 = md.messageLength;
    const ret3 = pool.update(largeChunk);
    const afterLen3 = md.messageLength;
    assert.strictEqual(afterLen3, beforeLen3 + largeChunk.length,
      'Large chunk length should be added correctly');
    assert.strictEqual(ret3, md, 'update should still return the md object');

    done();
  });
});