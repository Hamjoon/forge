let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[30].update', function (done) {
    // Grab the pool at index 30
    const pool = node_forge.random.pools[30];

    // Verify the pool exists
    assert.ok(pool, 'Pool at index 30 should exist');

    // Record the initial size of the pool (number of bytes of entropy stored)
    const initialSize = pool.size || 0;

    // Update the pool with a known string using explicit UTF‑8 encoding
    pool.update('hello world', 'utf8');

    // Record the size after the first update
    const afterFirstUpdateSize = pool.size || 0;

    // The size should have increased (or at least be different)
    assert.notStrictEqual(
      afterFirstUpdateSize,
      initialSize,
      'Pool size should change after first update'
    );

    // Perform a second update without specifying an encoding (defaults to UTF‑8)
    const beforeSecondUpdateSize = pool.size || 0;
    pool.update('another test');
    const afterSecondUpdateSize = pool.size || 0;

    // The size should change again
    assert.notStrictEqual(
      afterSecondUpdateSize,
      beforeSecondUpdateSize,
      'Pool size should change after second update'
    );

    done();
  });
});