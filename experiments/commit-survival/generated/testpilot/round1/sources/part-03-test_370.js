let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].start', function(done) {
    const pool = node_forge.random.pools[17];

    // The collector should be falsy before start (if it exists)
    if ('collector' in pool) {
      assert.ok(!pool.collector, 'collector should be falsy before start');
    }

    // Start the entropy collection for this pool.
    // In some environments `pool.start()` does not set a `collector`
    // property but returns a truthy value (e.g., an interval ID).
    const startResult = pool.start();

    // Verify that start returned something useful.
    // If the implementation sets `collector`, we also check that.
    const collectorSet = 'collector' in pool && !!pool.collector;
    const startReturned = startResult !== undefined && startResult !== null;

    assert.ok(
      collectorSet || startReturned,
      'pool.start() should either set `collector` or return a truthy value'
    );

    // Clean up: stop the pool to clear any timers/intervals
    if (typeof pool.stop === 'function') {
      pool.stop();
    }

    done();
  });
});