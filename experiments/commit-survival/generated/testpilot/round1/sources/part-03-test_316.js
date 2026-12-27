let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[6].update', function(done) {
        // Grab the 7th entropy pool (index 6)
        const pool = node_forge.random.pools[6];

        // Record the length of the pool's internal entropy buffer before the update.
        // The pool tracks the number of bytes added in the `entropyLength` property.
        const beforeLength = typeof pool.entropyLength === 'number' ? pool.entropyLength : 0;

        // Define a test message and update the pool using UTF-8 encoding.
        const msg = 'abcd';
        pool.update(msg, 'utf8');

        // Record the length after the update.
        const afterLength = typeof pool.entropyLength === 'number' ? pool.entropyLength : 0;

        // The length should have increased exactly by the number of bytes added.
        // For UTF‑8 encoding, each ASCII character adds one byte.
        assert.strictEqual(afterLength, beforeLength + msg.length);

        done();
    });
});