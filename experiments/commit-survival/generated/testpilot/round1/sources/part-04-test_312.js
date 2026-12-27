let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[1].update', function(done) {
        // Grab the second entropy pool (index 1)
        const pool = node_forge.random.pools[1];
        // Ensure the pool object exists
        assert(pool, 'Entropy pool should exist');

        // Record the initial entropy (in bits)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Define a test message and its encoding
        const msg = 'forge-test-message';
        const encoding = 'utf8';

        // Update the pool with the test message
        pool.update(msg, encoding);

        // After update, the pool's entropy should have increased by msg.length * 8 bits
        const expectedIncrease = msg.length * 8;
        const newEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Verify the entropy increase
        assert.strictEqual(newEntropy, initialEntropy + expectedIncrease,
            `Entropy should increase by ${expectedIncrease} bits`);

        done();
    });
});