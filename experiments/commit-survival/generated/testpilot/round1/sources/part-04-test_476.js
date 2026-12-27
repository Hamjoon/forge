let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.getBytesSync', function(done) {
        const count = 32;

        // Generate a random byte string of the requested length
        const bytes = node_forge.random.getBytesSync(count);
        // Verify the result is a string
        assert.strictEqual(typeof bytes, 'string');
        // Verify the length matches the requested count
        assert.strictEqual(bytes.length, count);

        // Generate a second random string and ensure it differs from the first
        const bytes2 = node_forge.random.getBytesSync(count);
        assert.notStrictEqual(bytes, bytes2, 'Two successive calls should not return identical data');

        done();
    });
});