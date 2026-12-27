let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getInt16Le', function(done) {
        // Create a new DataBuffer and write two bytes in little‑endian order.
        const db = new node_forge.util.DataBuffer();
        // LSB first (0x34), then MSB (0x12) => expected value 0x1234 (4660)
        db.putByte(0x34);
        db.putByte(0x12);
        // Reset the read offset to the start of the buffer.
        db.read = 0;
        // Read a signed 16‑bit integer in little‑endian format.
        const value = db.getInt16Le();
        // Verify the value is as expected.
        assert.strictEqual(value, 0x1234);
        // Ensure the read offset advanced by 2 bytes.
        assert.strictEqual(db.read, 2);
        done();
    });
});