let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[24].start', function(done) {
        try {
            // Start the specific entropy pool
            node_forge.random.pools[24].start();

            // After starting, we should be able to generate random bytes
            const numBytes = 16;
            const randomBytes = node_forge.random.getBytesSync(numBytes);

            // Verify the output type and length
            assert.strictEqual(typeof randomBytes, 'string');
            assert.strictEqual(randomBytes.length, numBytes);

            // Ensure the bytes are not all zero (very unlikely for true randomness)
            const allZero = randomBytes.spl