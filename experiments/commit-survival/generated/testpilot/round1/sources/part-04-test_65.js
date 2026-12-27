let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.clear', function(done) {
        // Create a DataBuffer with known content
        const buf = node_forge.util.createBuffer('test data', 'utf8');
        // Verify the buffer initially contains the expected number of bytes
        assert.strictEqual(buf.length(), 9);
        // Clear the buffer
        buf.clear();
        // After clearing, the buffer should be empty
        assert.strictEqual(buf.length(), 0);
        assert.strictEqual(buf.getBytes(), '');
        done();
    });
});