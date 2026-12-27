let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getInt32Le', function(done) {
        // Create a buffer with known little‑endian 32‑bit values.
        // Bytes: 0x78 0x56 0x34 0x12 represent the integer 0x12345678 (305419896)
        // Followed by 0x01 0x00 0x00 0x00 which represent the integer 1
        const rawBytes = '\x78\x56\x34\x12\x01\x00\x00\x00';
        const buf = node_forge.util.createBuffer(rawBytes, 'raw');

        // First read – should return 0x12345678
        const first = buf.getInt32Le();
        assert.strictEqual(first, 0x12345678, 'First 32‑bit little‑endian integer is incorrect');

        // Second read – should return 1
        const second = buf.getInt32Le();
        assert.strictEqual(second, 1, 'Second 32‑bit little‑endian integer is incorrect');

        // Ensure the internal read offset has advanced by 8 bytes total
        // Attempting to read again should yield 0 (since we are at the end of the buffer)
        const third = buf.getInt32Le();
        assert.strictEqual(third, 0, 'Reading past the buffer should return 0');

        done();
    });
});