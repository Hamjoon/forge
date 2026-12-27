let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[15].update', function (done) {
    // Grab the 16th entropy pool (index 15)
    const pool = node_forge.random.pools[15];
    // Ensure the pool exists
    assert(pool, 'Pool 15 should exist');

    // Record the initial seed length (fallback to 0 if undefined)
    const initialSeedLength = typeof pool.seed === 'string' ? pool.seed.length : 0;

    // Update the pool with a UTF‑8 string
    pool.update('some random data for entropy', 'utf8');

    // Verify that the seed grew (i.e., entropy was added)
    const afterUtf8SeedLength = typeof pool.seed === 'string' ? pool.seed.length : 0;
    assert(
      afterUtf8SeedLength > initialSeedLength,
      'Seed length should increase after UTF‑8 update'
    );

    // Update the pool with a binary string
    const beforeBinarySeedLength = afterUtf8SeedLength;
    pool.update('01010101', 'binary');

    // Verify that the seed grew again
    const afterBinarySeedLength = typeof pool.seed === 'string' ? pool.seed.length : 0;
    assert(
      afterBinarySeedLength > beforeBinarySeedLength,
      'Seed length should increase after binary update'
    );

    done();
  });
});