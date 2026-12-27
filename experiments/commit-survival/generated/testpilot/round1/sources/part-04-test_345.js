let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[8].start', function (done) {
    const pool = node_forge.random.pools[8];

    // Verify the pool exists
    assert(pool, 'Pool 8 should exist');

    // start() should not throw an exception
    assert.doesNotThrow(() => pool.start(), 'Calling start() should not throw');

    // After start, the pool should have an internal timer.
    // The exact property name may differ between versions (e.g., _timer or _timerId).
    // We simply verify that *some* timer‑like property is truthy.
    const hasTimer = !!pool._timer || !!pool._timerId || !!pool.timer;
    assert(
      hasTimer,
      'Pool should have a timer (e.g., _timer, _timerId, or timer) after start'
    );

    // Clean up: stop the pool to clear the interval and avoid side‑effects
    assert.doesNotThrow(() => pool.stop(), 'Calling stop() should not throw');

    done();
  });
});