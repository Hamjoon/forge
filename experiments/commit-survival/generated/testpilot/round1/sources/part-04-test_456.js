let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[29].update', function (done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[29];
    // Verify the pool exists
    assert(pool, 'Pool 29 should exist');

    // Helper to get the current amount of entropy (in bytes) stored in the pool.
    // Forge stores the raw entropy in a string called `entropy`.
    const getEntropyBytes = p => (p.entropy ? p.entropy.length : 0);

    // Record the initial entropy length (may be undefined, treat as 0)
    const initialLength = getEntropyBytes(pool);

    // Update the pool with a UTF‑8 string
    const utf8Msg = 'abcd';
    pool.update(utf8Msg, 'utf8');

    // After the update the entropy length should have increased by the
    // number of bytes added (utf8Msg.length == 4)
    const afterUtf8Length = getEntropyBytes(pool);
    assert.strictEqual(
      afterUtf8Length,
      initialLength + utf8Msg.length,
      'entropy length should increase by the UTF‑8 message length'
    );

    // Update the pool with binary data (Buffer)
    const binaryMsg = Buffer.from([0x01, 0x02, 0x03]);
    pool.update(binaryMsg, 'binary');

    // The entropy length should now reflect the additional binary bytes
    const afterBinaryLength = getEntropyBytes(pool);
    assert.strictEqual(
      afterBinaryLength,
      afterUtf8Length + binaryMsg.length,
      'entropy length should increase by the binary message length'
    );

    done();
  });
});