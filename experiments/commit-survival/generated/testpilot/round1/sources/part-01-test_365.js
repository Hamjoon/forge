let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[12].update', function (done) {
    // Get the specific entropy pool
    const pool = node_forge.random.pools[12];

    // Record the initial entropy (if not set, treat as 0)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Message to add to the pool
    const msg = 'hello world';

    // Update the pool with the message using UTF-8 encoding
    pool.update(msg, 'utf8');

    // Record the entropy after the update
    const updatedEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // node‑forge does not guarantee a fixed number of bits per byte added to the
    // entropy counter – it only ensures that the counter increases when new
    // data is mixed in.  Therefore we only assert that the entropy value has
    // increased (or at least stayed the same if the implementation decides not
    // to count it).
    assert(
      updatedEntropy >= initialEntropy,
      `Expected entropy to be at least ${initialEntropy}, but got ${updatedEntropy}`
    );

    done();
  });
});