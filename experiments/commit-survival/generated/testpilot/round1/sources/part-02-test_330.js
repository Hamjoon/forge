let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[3].update', function(done) {
        // Grab the 4th entropy pool (index 3)
        const pool = node_forge.random.pools[3];

        // Record the initial entropy estimate (if undefined treat as 0)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a known string using UTF‑8 encoding
        const msg = 'forge-test';
        pool.update(msg, 'utf8');

        // After the update the pool should have increased its entropy estimate
        const updatedEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // The entropy should have grown – at least one byte (8 bits) added
        assert(updatedEntropy > initialEntropy, 'Entropy should increase after update');

        // The update method does not return a value (should be undefined)
        const ret = pool.update('another', 'utf8');
        assert.strictEqual(ret, undefined, 'update should return undefined');

        done();
    });
});