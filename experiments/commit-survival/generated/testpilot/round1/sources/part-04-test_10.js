let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putInt32', function(done) {
        // Create an empty ByteBuffer
        const buffer = node_forge.util.createBuffer();

        // Test a known positive integer (big‑endian representation)
        const testValue = 0x01020304; // decimal 16909060
        buffer.putInt32(testValue);
        // The buffer should now contain the bytes 01 02 03 04
        assert.strictEqual(buffer.toHex(), '01020304', 'putInt32 should write big‑endian bytes');

        // Reset the buffer for a second test
        const buffer2 = node_forge.util.createBuffer();

        // Test a negative integer (two's complement)
        const negativeValue = -1; // 0xFFFFFFFF in two's complement
        buffer2.putInt32(negativeValue);
        // The buffer should contain four 0xFF bytes
        assert.strictEqual(buffer2.toHex(), 'ffffffff', 'putInt32 should handle negative numbers as two\'s complement');

        done();
    });
});