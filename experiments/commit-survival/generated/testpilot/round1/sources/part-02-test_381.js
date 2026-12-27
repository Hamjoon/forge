let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[14].start', function (done) {
    // Ensure the pool exists
    const pool = node_forge.random.pools[14];
    assert(pool, 'Pool 14 should exist');

    // Calling start should not throw an error
    assert.doesNotThrow(() => {
      pool.start();
    }, 'Calling start should not throw');

    // The pool may already have a timer set internally, or it may not expose it.
    // We simply clean it up if it exists so the test process can exit cleanly.
    if (pool._timer) {
      clearTimeout(pool._timer);
      pool._timer = null;
    }

    done();
  });
});