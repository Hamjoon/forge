let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[23].update', function (done) {
    try {
      // Grab the pool we want to test
      const pool = node_forge.random.pools[23];
      assert(pool, 'Pool 23 should exist');

      // -----------------------------------------------------------------
      // Reset the pool so that we start from a known (empty) state.
      // Some versions of node‑forge keep the pool partially filled and
      // stop adding more entropy once a maximum size is reached.
      // -----------------------------------------------------------------
      if (Array.isArray(pool.entropy)) {
        pool.entropy.length = 0;
      }
      if (typeof pool.entropyLength === 'number') {
        pool.entropyLength = 0;
      }

      // Helper to get the current amount of entropy stored in the pool
      const getEntropyCount = () => {
        // Different versions of node‑forge expose the count differently
        if (typeof pool.entropyLength === 'number') {
          return pool.entropyLength;
        }
        if (Array.isArray(pool.entropy)) {
          return pool.entropy.length;
        }
        // Fallback – treat as zero if we cannot determine
        return 0;
      };

      // Record the initial entropy count (should be 0 after the reset)
      const initialCount = getEntropyCount();

      // -----------------------------------------------------------------
      // Update the pool with a UTF‑8 string
      // -----------------------------------------------------------------
      const msg = 'test entropy data';
      pool.update(msg, 'utf8');

      // Verify that the entropy count increased
      const afterStringCount = getEntropyCount();
      assert(
        afterStringCount > initialCount,
        `entropy count should increase after string update (was ${initialCount}, now ${afterStringCount})`
      );

      // Record count before binary update
      const beforeBinaryCount = getEntropyCount();

      // -----------------------------------------------------------------
      // Update the pool with binary data (Buffer)
      // node‑forge expects a binary *string*, not a Buffer, so we convert.
      // -----------------------------------------------------------------
      const binMsg = Buffer.from([0x00, 0xFF, 0xAA, 0x55]);
      pool.update(binMsg.toString('binary'), 'binary');

      // Verify that the entropy count increased again
      const afterBinaryCount = getEntropyCount();
      assert(
        afterBinaryCount > beforeBinaryCount,
        `entropy count should increase after binary update (was ${beforeBinaryCount}, now ${afterBinaryCount})`
      );

      done();
    } catch (err) {
      done(err);
    }
  });
});