let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.putInt16Le', function(done) {
        // Create a new DataBuffer instance
        let buffer = new node_forge.util.DataBuffer();

        // Write a known 16‑bit value in little‑endian order
        let ret = buffer.putInt16Le(0x1234);
        // putInt16Le should return the buffer itself (for chaining)
        assert.strictEqual(ret, buffer, 'putInt16Le should return the buffer itself');

        // After one write the buffer length should be 2 bytes
        assert.strictEqual(buffer.length(), 2, 'buffer length should be 2 after writing one int16');

        // Retrieve the raw bytes as a string
        let bytes = buffer.bytes();
        assert.strictEqual(bytes.length, 2, 'bytes string length should be 2');

        // Verify little‑endian byte order: low byte first, high byte second
        assert.strictEqual(bytes.charCodeAt(0), 0x34, 'first byte should be low‑order byte (0x34)');
        assert.strictEqual(bytes.charCodeAt(1), 0x12, 'second byte should be high‑order byte (0x12)');

        // Write a second value and ensure the write offset advances correctly
        buffer.putInt16Le(0xABCD);
        assert.strictEqual(buffer.length(), 4, 'buffer length should be 4 after second write');

        // Check the newly added bytes
        let allBytes = buffer.bytes();
        assert.strictEqual(allBytes.charCodeAt(2), 0xCD, 'third byte should be low‑order byte of second value (0xCD)');
        assert.strictEqual(allBytes.charCodeAt(3), 0xAB, 'fourth byte should be high‑order byte of second value (0xAB)');

        done();
    });
});