let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools out‑of‑range access throws TypeError', function (done) {
    // Determine an index that is guaranteed to be out of bounds.
    const outOfRangeIndex = node_forge.random.pools.length; // one past the last valid index

    // Verify that the selected index really is undefined.
    const pool = node_forge.random.pools[outOfRangeIndex];
    assert.strictEqual(
      pool,
      undefined,
      `Expected pools[${outOfRangeIndex}] to be undefined`
    );

    // Attempting to call a method on undefined should throw a TypeError.
    assert.throws(
      () => {
        // This line should throw because `pool` is undefined.
        node_forge.random.pools[outOfRangeIndex].update('test message', 'utf8');
      },
      TypeError,
      'Calling update on undefined should throw TypeError'
    );

    done();
  });
});