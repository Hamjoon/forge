let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[31].update', function(done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[31];

    // Preserve original state so we can restore it after the test
    const originalEntropy = pool.entropy;
    const originalPool = pool.pool ? pool.pool.slice() : null;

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
    }

    done();
  });
});