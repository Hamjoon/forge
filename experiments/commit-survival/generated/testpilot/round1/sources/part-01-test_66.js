let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.last', function(done) {
        // Create a new DataBuffer instance
        const db = new node_forge.util.DataBuffer();

        // Write a known sequence of bytes
        db.putByte(0x12);
        db.putByte(0x34);
        db.putByte(0x56);

        // The last byte written should be 0x56
        const lastByte = db.last();

        // Verify that the returned value matches the expected last byte
        assert.strictEqual(lastByte, 0x56);

        done();
    });
});