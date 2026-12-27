let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putBuffer', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Create a source buffer with known content
        const src = new ByteBuffer();
        src.putBytes('abc');

        // Create a destination buffer with initial content
        const dest = new ByteBuffer();
        dest.putBytes('123');

        // Use putBuffer and capture the return value
        const ret = dest.putBuffer(src);

        // Verify that the method returns the destination buffer itself
        assert.strictEqual(ret, dest, 'putBuffer should return the destination ByteBuffer');

        // Verify that the destination now contains the concatenated bytes
        assert.strictEqual(dest.bytes(), '123abc', 'Destination buffer should contain concatenated bytes');

        done();
    });
});