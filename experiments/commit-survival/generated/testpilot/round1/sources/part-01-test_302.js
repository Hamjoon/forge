let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].update', function(done) {
    // Grab the first entropy pool
    const pool = node_forge.random.pools[0];

    // Ensure the internal message‑digest state is clean.
    // Most pool implementations expose a `reset` method on the md object.
    if (pool.md && typeof pool.md.reset === 'function') {
      pool.md.reset();
    }

    // Helper to safely read the current message length (may be undefined initially)
    const getMsgLen = () => (pool.md && typeof pool.md.messageLength === 'number')
      ? pool.md.messageLength
      : 0;

    // Record the length before any updates.
    const initialLen = getMsgLen();

    // 1️⃣ Update with a UTF‑8 string and explicit encoding.
    const msg1 = 'abcd';               // 4 bytes in UTF‑8
    const ret1 = pool.update(msg1, 'utf8');

    // The method should return the same md object.
    assert.strictEqual(ret1, pool.md, 'update should return the internal md object');

    // Verify that the message length increased by the exact number of bytes.
    const afterLen1 = getMsgLen();
    assert.strictEqual(afterLen1, initialLen + msg1.length,
      'messageLength should increase by the length of the UTF‑8 encoded input');

    // 2️⃣ Update with a raw binary string (no encoding argument).
    const msg2 = 'efgh';               // also 4 bytes
    const ret2 = pool.update(msg2);

    // The returned md object should still be the same.
    assert.strictEqual(ret2, pool.md, 'subsequent update should still return the same md object');

    // Verify cumulative length.
    const afterLen2 = getMsgLen();
    assert.strictEqual(afterLen2, afterLen1 + msg2.length,
      'messageLength should accumulate across multiple updates');

    done();
  });
});