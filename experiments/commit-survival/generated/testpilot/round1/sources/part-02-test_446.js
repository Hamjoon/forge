let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[27].update', function(done) {
    try {
      // Use the public accessor to retrieve the pool – this works across
      // different versions of node‑forge (the raw `pools` array is no longer
      // guaranteed to expose the internal fields directly).
      const pool = node_forge.random.getPool(27);

      // Sanity check that the pool and its internals exist
      assert(pool, 'Random pool 27 should exist');
      assert(pool.md, 'Pool should have an md (message digest) object');
      assert(pool._input, 'Pool should have an internal input buffer');

      // Reset internal state to a known baseline (only for this test run)
      // The md object may retain state across calls, so we re‑create it.
      // node‑forge does not expose a direct reset, but we can replace it safely.
      pool.md = node_forge.md.sha256.create(); // any hash works for length tracking
      pool.md.messageLength = 0;
      pool.md.fullMessageLength = [0, 0];
      pool._input = node_forge.util.createBuffer();

      // First update using UTF‑8 encoding
      const msgUtf8 = 'abc'; // 3 ASCII characters => 3 bytes
      pool.update(msgUtf8, 'utf8');

      // Verify that the message length counters were updated correctly
      assert.strictEqual(pool.md.messageLength, 3,
        'messageLength should be 3 after UTF‑8 update');
      assert.deepStrictEqual(pool.md.fullMessageLength, [0, 3],
        'fullMessageLength should reflect 3 bytes (low 32‑bits = 3, high = 0)');

      // Second update using binary (no encoding conversion)
      // Use a string with a byte value > 0x7F to ensure encoding matters.
      const binaryMsg = String.fromCharCode(0xFF, 0x00, 0x7F); // 3 bytes
      pool.update(binaryMsg, 'binary');

      // After the second update the total length should be 6 bytes
      assert.strictEqual(pool.md.messageLength, 6,
        'messageLength should be 6 after second binary update');
      assert.deepStrictEqual(pool.md.fullMessageLength, [0, 6],
        'fullMessageLength should reflect 6 bytes total');

      // Ensure the internal input buffer has been compacted (length should be 0
      // because _update processes all buffered data for the hash algorithm).
      // The exact behavior may vary, but it must not be larger than the original
      // message size.
      assert.strictEqual(pool._input.length(), 0,
        'Input buffer should be empty after processing');

      done();
    } catch (err) {
      done(err);
    }
  });
});