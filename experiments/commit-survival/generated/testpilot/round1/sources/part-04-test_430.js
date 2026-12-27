let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[25].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[25];

        // Record the initial entropy (if undefined, treat as 0)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Provide a deterministic message and encoding
        const msg = 'unit-test-message';
        const encoding = 'utf8';

        // Perform the update
        pool.update(msg, encoding);

        // After the update the pool's entropy should have increased
        const updatedEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert.ok(updatedEntropy > initialEntropy, 'Entropy should increase after update');

        done();
    });
});