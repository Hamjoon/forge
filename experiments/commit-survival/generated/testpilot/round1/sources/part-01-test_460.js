let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[31] starts correctly', function (done) {
    // Verify the pool exists
    const pool = node_forge.random.pools[31];
    assert(pool, 'Pool 31 should exist');

    // The start method should exist and be callable without throwing
    // (the pool itself does not expose a start method – the global
    //  random.start() starts all pools).  We therefore call the global
    //  start function.
    assert.strictEqual(
      typeof node_forge.random.start,
      'function',
      'node_forge.random.start should be a function'
    );
    assert.doesNotThrow(() => node_forge.random.start(), 'Calling random.start should not throw');

    // Give the start routine a tick to set its internal flag.
    // In most versions the flag is stored as `_started` on the pool.
    setImmediate(() => {
      const startedFlag = pool._started || pool.started || pool.isRunning;
      assert(
        startedFlag,
        'Pool should be marked as started after calling random.start()'
      );
      done();
    });
  });
});