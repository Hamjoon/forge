let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[27].update', function (done) {
    try {
      // Grab the specific entropy pool
      const pool = forge.random.pools[27];
      // Ensure the pool object and its update method exist
      assert.ok(pool, 'Pool should exist');
      assert.strictEqual(typeof pool.update, 'function', 'Pool should have an update method');

      // Perform an update with a known string and encoding
      const testMsg = 'unit-test-message';
      pool.update(testMsg, 'utf8');

      // Some versions of node‑forge expose the entropy count as `entropy`
      // or as `entropyBits`.  We just need to verify that a numeric,
      // positive value is present after the update.
      const entropy =
        typeof pool.entropy === 'number'
          ? pool.entropy
          : typeof pool.entropyBits === 'number'
          ? pool.entropyBits
          : null;

      assert.ok(
        typeof entropy === 'number' && entropy > 0,
        'Entropy should be a positive number after update'
      );

      // Additional sanity check: calling update with a Buffer (binary) should not throw
      const binaryData = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
      pool.update(binaryData, 'binary');

      // If we reach this point, the test succeeded
      done();
    } catch (err) {
      done(err);
    }
  });
});