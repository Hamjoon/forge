let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getInt16Le', function(done) {
        // Create a ByteBuffer and write two bytes in little‑endian order.
        // 0x34 (low byte) followed by 0x12 (high byte) should be read as 0x1234 (4660).
        const bb = new node_forge.util.ByteBuffer();
        bb.putByte(0x34);
        bb.putByte(0x12);

        // Ensure the read pointer starts at 0.
        assert.strictEqual(bb.read, 0, 'initial read position should be 0');

        // Call the method under test.
        const value = bb.getInt16Le();

        // Verify the returned integer is correct.
        assert.strictEqual(value, 0x1234, 'getInt16Le should return 0x1234 (4660)');

        // Verify that the read pointer advanced by 2 bytes.
        assert.strictEqual(bb.read, 2, 'read position should advance by 2 after getInt16Le');

        done();
    });
});