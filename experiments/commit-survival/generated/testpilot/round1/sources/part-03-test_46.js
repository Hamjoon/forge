let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getInt32', function(done) {
        // Create a new DataBuffer (ByteStringBuffer) and write a known 32‑bit integer.
        const buffer = new node_forge.util.ByteStringBuffer();
        const expected = 0x01020304; // 16909060 in decimal
        buffer.putInt32(expected); // write the integer; read pointer stays at 0

        // Verify that getInt32 reads the value correctly.
        const actual = buffer.getInt32();
        assert.strictEqual(actual, expected, 'getInt32 should return the written 32‑bit integer');

        // Verify that the internal read offset has advanced by 4 bytes.
        assert.strictEqual(buffer.read, 4, 'read offset should be incremented by 4 after getInt32');

        done();
    });
});