let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putBuffer', function(done) {
        // Create a source buffer with known content
        const src = node_forge.util.createBuffer('source');
        // Create a destination buffer with known content
        const dest = node_forge.util.createBuffer('dest');

        // Call putBuffer and capture the return value
        const ret = dest.putBuffer(src);

        // The method should return the destination buffer itself
        assert.strictEqual(ret, dest, 'putBuffer should return the destination buffer');

        // After the call, the destination buffer should contain its original data
        // followed by the source data
        assert.strictEqual(dest.bytes(), 'destsource', 'Destination buffer should contain concatenated data');

        // The source buffer should be cleared
        assert.strictEqual(src.bytes(), '', 'Source buffer should be cleared after putBuffer');
        // Additionally, its length should be zero
        assert.strictEqual(src.length(), 0, 'Source buffer length should be zero');

        done();
    });
});