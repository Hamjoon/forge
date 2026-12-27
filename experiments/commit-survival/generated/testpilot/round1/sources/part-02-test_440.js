let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[26].start', function (done) {
    // Grab the pool at index 26
    const pool = forge.random.pools[26];
    // Verify the pool exists
    assert(pool, 'Pool 26 should exist');

    // Start the pool
    pool.start();

    // In some versions the timer is stored in `_timer`,
    // in others it is stored in `timer`.  Check both.
    const timer = pool._timer || pool.timer;
    assert(timer, 'Pool should have a timer after start');

    // Clean up: stop the pool to clear the interval and avoid side‑effects.
    pool.stop();

    done();
  });
});