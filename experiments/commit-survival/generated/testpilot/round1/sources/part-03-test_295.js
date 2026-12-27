let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[2].update', function (done) {
    const pool = node_forge.random.pools[2];
    // sanity‑check that the pool exists
    assert.ok(pool, 'random.pools[2] should exist');

    // Preserve original state so the test is self‑contained
    const originalEntropy = pool.entropy;
    // `seed` may be undefined until the first update – handle that safely
    const originalSeed = pool.seed ? pool.seed.slice() : undefined;
    const originalSeedLength = pool.seed ? pool.seed.length : 0;

    const msg = 'hello world';
    const msgByteLength = Buffer.byteLength(msg, 'utf8');

    // Call the method under test
    pool.update(msg, 'utf8');

    // Verify that entropy increased by the number of bytes added
    assert.strictEqual(pool.entropy, originalEntropy + msgByteLength);

    // Verify that the seed array grew by the same amount
    // (seed may have been created by the update call)
    assert.ok(pool.seed, 'pool.seed should be defined after update');
    assert.strictEqual(pool.seed.length, originalSeedLength + msgByteLength);

    // Restore original state to avoid side effects for other tests
    pool.entropy = originalEntropy;
    if (originalSeed !== undefined) {
      // restore the original seed contents
      pool.seed = originalSeed;
    } else {
      // if there was no seed before, remove it again
      delete pool.seed;
    }

    done();
  });
});