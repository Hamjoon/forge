let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[25].update', function (done) {
    // Grab the specific entropy pool (ensure it exists)
    const pool = node_forge.random.pools[25];
    assert.ok(pool, 'Entropy pool 25 should exist');

    // Record the initial buffer length (if undefined, treat as 0)
    const initialLength = pool.buffer ? pool.buffer.length : 0;

    // Provide a deterministic message and encoding
    const msg = 'unit-test-message';
    const encoding = 'utf8';

    // Perform the update
    pool.update(msg, encoding);

    // After the update the pool's buffer should have grown
    const updatedLength = pool.buffer ? pool.buffer.length : 0;
    assert.ok(
      updatedLength > initialLength,
      `Buffer length should increase after update (was ${initialLength}, now ${updatedLength})`
    );

    done();
  });
});