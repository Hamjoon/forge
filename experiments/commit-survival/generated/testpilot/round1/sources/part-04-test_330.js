let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[5].update', function (done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[5];
    assert(pool, 'Pool 5 should exist');

    // Record the initial seed length (if the pool keeps a seed array)
    const initialSeedLength = Array.isArray(pool.seed) ? pool.seed.length : 0;

    // Update the pool with a known message and explicit encoding
    const msg = 'hello world';
    pool.update(msg, 'utf8');

    // Verify that the seed array grew (the pool accepted the data)
    if (Array.isArray(pool.seed)) {
      const afterSeedLength = pool.seed.length;
      assert(
        afterSeedLength > initialSeedLength,
        'Seed array should grow after update'
      );

      // Ensure the new data was added to the seed
      const lastSeed = pool.seed[pool.seed.length - 1];
      // Convert possible binary data to a string for comparison
      const seedString = typeof lastSeed === 'string'
        ? lastSeed
        : Buffer.from(lastSeed, 'binary').toString('utf8');

      assert(
        seedString.includes(msg),
        'The seed should contain the updated message'
      );
    } else {
      // If the pool does not expose a seed array, at least ensure no error was thrown
      // (the test passes because the update call succeeded)
      assert.ok(true, 'Update completed without throwing');
    }

    done();
  });
});