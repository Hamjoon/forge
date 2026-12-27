let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[9].update', function(done) {
        // Grab the 10th entropy pool (index 9)
        const pool = node_forge.random.pools[9];
        assert.ok(pool, 'The pool at index 9 should exist');

        // Record initial entropy if the property exists
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a UTF‑8 string
        const testString = 'hello world';
        pool.update(testString, 'utf8');

        // Verify that entropy increased (if the pool tracks entropy)
        if (typeof pool.entropy === 'number') {
            assert.ok(pool.entropy > initialEntropy, 'Entropy should increase after UTF‑8 update');
        }

        // Some pool implementations keep the raw data in a `data` field.
        // If present, ensure the updated string is now part of that data.
        if (typeof pool.data === 'string') {
            assert.ok(pool.data.includes(testString), 'Pool data should contain the updated UTF‑8 string');
        }

        // Perform a binary update and ensure entropy grows again
        const binaryMsg = Buffer.from([0x00, 0xFF, 0x7A]).toString('binary');
        const beforeBinaryEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        pool.update(binaryMsg, 'binary');

        if (typeof pool.entropy === 'number') {
            assert.ok(pool.entropy > beforeBinaryEntropy, 'Entropy should increase after binary update');
        }

        // If the pool stores raw binary data, check that it was appended.
        if (typeof pool.data === 'string') {
            // Convert the binary message back to a string for comparison
            const expectedBinary = Buffer.from([0x00, 0xFF, 0x7A]).toString('binary');
            assert.ok(pool.data.includes(expectedBinary), 'Pool data should contain the updated binary string');
        }

        done();
    });
});