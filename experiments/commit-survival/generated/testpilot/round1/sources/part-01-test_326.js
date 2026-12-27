let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[4].update', function(done) {
    // Grab the 5th entropy pool (index 4)
    const pool = node_forge.random.pools[4];
    // Ensure the pool object exists
    assert(pool, 'Expected pool at index 4 to exist');

    // Record the initial entropy estimate (default to 0 if missing)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Update the pool with some known data (UTF‑8 string)
    pool.update('hello world', 'utf8');

    // After the update the entropy estimate should be a valid number and
    // should not be less than it was before the update.
    const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
    assert(!Number.isNaN(afterEntropy), 'Entropy should be a valid number after update');
    assert(afterEntropy >= initialEntropy, 'Entropy should not decrease after update');

    // The update method does not return a value; ensure it returns undefined
    const result = pool.update('more data', 'utf8');
    assert.strictEqual(result, undefined, 'update should return undefined');

    done();
  });
});