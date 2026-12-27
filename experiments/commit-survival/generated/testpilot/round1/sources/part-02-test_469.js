let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[31].update', function(done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[31];

    // ---- Guard against missing internal fields (different forge versions) ----
    // Save the original values (they may be undefined in some versions)
    const originalEntropy = pool.entropy;
    const originalPool = pool.pool ? pool.pool.slice() : null;

    // Ensure the pool has the expected shape so we can test entropy changes
    if (typeof pool.entropy !== 'number') {
      // If entropy is not a number, initialise it to 0 – this mirrors the
      // behaviour of forge's internal PRNG when it first starts collecting.
      pool.entropy = 0;
    }
    if (!Array.isArray(pool.pool)) {
      // Initialise the internal byte array if it does not exist.
      pool.pool = [];
    }

    // 1. Verify that update returns the pool itself
    const ret = pool.update('hello', 'utf8');
    assert.strictEqual(ret, pool, 'update should return the pool object');

    // 2. Verify that entropy increased after the update
    const afterEntropy = pool.entropy;
    assert(
      afterEntropy > originalEntropy,
      `entropy should increase after update (was ${originalEntropy}, now ${afterEntropy})`
    );

    // 3. Verify that calling update with binary encoding also works
    const binaryData = Buffer.from('world', 'utf8').toString('binary');
    const beforeEntropy2 = pool.entropy;
    pool.update(binaryData, 'binary');
    const afterEntropy2 = pool.entropy;
    assert(
      afterEntropy2 > beforeEntropy2,
      'entropy should increase after binary update'
    );

    // Clean up: restore original state to avoid side‑effects for other tests
    pool.entropy = originalEntropy;
    if (originalPool) {
      pool.pool = originalPool;
    } else {
      // If the pool originally didn't exist, remove the temporary one we added
      delete pool.pool;
    }

    done();
  });
});