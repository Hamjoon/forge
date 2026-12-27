let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putBuffer', function(done) {
        // Create two DataBuffer instances with known content
        const src = node_forge.util.createBuffer('abc');
        const dest = node_forge.util.createBuffer('123');

        // Call putBuffer and capture the return value
        const ret = dest.putBuffer(src);

        // Verify that the method returns the destination buffer (this)
        assert.strictEqual(ret, dest, 'putBuffer should return the destination buffer');

        // Verify that the destination buffer now contains the concatenated data
        assert.strictEqual(dest.getBytes(), '123abc', 'Destination buffer should contain concatenated data');

        // Verify that the source buffer has been cleared
        assert.strictEqual(src.getBytes(), '', 'Source buffer should be cleared after putBuffer');

        done();
    });
});