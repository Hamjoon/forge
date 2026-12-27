let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putBuffer', function(done) {
        // Create a source ByteBuffer with known data
        const source = new node_forge.util.ByteBuffer();
        source.putBytes('test-data-123');

        // Create a target ByteBuffer (initially empty)
        const target = new node_forge.util.ByteBuffer();

        // Call putBuffer and verify it returns the target instance
        const ret = target.putBuffer(source);
        assert.strictEqual(ret, target, 'putBuffer should return the target ByteBuffer');

        // Retrieve the bytes from the target and verify they match the source data
        const result = target.getBytes();
        assert.strictEqual(result, 'test-data-123', 'target should contain the bytes from source');

        done();
    });
});