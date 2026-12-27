let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.getBytesSync returns the correct number of bytes', function(done) {
        // Request a small amount of entropy; the function should return a string of that length.
        const needed = 16;
        // Use getBytesSync which reliably returns a binary string of the requested length.
        const result = node_forge.random.getBytesSync(needed);
        // Verify the result is a string and has the expected length.
        assert.strictEqual(typeof result, 'string');
        assert.strictEqual(result.length, needed);
        done();
    });
});