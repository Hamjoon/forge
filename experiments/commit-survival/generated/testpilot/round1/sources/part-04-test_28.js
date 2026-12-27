let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.last', function(done) {
        // Buffer with known content
        let buf = new node_forge.util.ByteBuffer();
        buf.putBytes('Hello');
        // The last character is 'o' (ASCII 111)
        assert.strictEqual(buf.last(), 'o'.charCodeAt(0));

        // Empty buffer should yield NaN (charCodeAt on -1)
        let empty = new node_forge.util.ByteBuffer();
        assert.ok(isNaN(empty.last()));

        done();
    });
});