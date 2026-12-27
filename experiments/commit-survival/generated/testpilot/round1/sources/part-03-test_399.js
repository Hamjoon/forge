let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[22].update', function (done) {
    const pool = node_forge.random.pools[22];
    // Verify the pool exists
    assert.ok(pool, 'Pool 22 should exist');

    // Capture the initial entropy (default to 0 if undefined)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Capture the initial data (default to empty string if undefined)
    const initialData =
      pool.data && typeof pool.data.bytes === 'function' ? pool.data.bytes() : '';

    const msg = 'hello';
    const encoding = 'utf8';

    // Perform the update
    pool.update(msg, encoding);

    // New entropy after the update
    const newEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Verify entropy increased (it may not be exactly msg.length * 8, but it should be larger)
    assert.ok(
      newEntropy > initialEntropy,
      `Entropy should increase after update (was ${initialEntropy}, now ${newEntropy})`
    );

    // Verify that the pool's data now ends with the updated message
    const newData =
      pool.data && typeof pool.data.bytes === 'function' ? pool.data.bytes() : '';
    assert.ok(
      newData.endsWith(msg),
      'Pool data should end with the updated message'
    );

    done();
  });
});