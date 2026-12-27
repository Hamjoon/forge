let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[12].update', function(done) {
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

        // Each UTF‑8 character contributes at least 8 bits of entropy.
        // Verify that the entropy increased by at least msg.length * 8 bits.
        assert(updatedEntropy >= initialEntropy + msg.length * 8, 
            `Expected entropy to increase by at least ${msg.length * 8} bits`);

        done();
    });
});