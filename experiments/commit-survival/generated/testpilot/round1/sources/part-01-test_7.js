let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putInt16Le', function(done) {
        // Create a new ByteBuffer
        const buffer = node_forge.util.createBuffer();

        // Write a known positive 16‑bit integer in little‑endian order
        buffer.putInt16Le(0x1234);
        // Reset read position to the start
        buffer.seek(0);
        // Read the two bytes back
        const bytes = buffer.getBytes(2);
        // Verify length and byte order (little‑endian: low byte first)
        assert.strictEqual(bytes.length, 2);
        assert.strictEqual(bytes.charCodeAt(0), 0x34);
        assert.strictEqual(bytes.charCodeAt(1), 0x12);

        // Write a negative 16‑bit integer (should be stored as two's complement)
        const bufferNeg = node_forge.util.createBuffer();
        bufferNeg.putInt16Le(-1);
        bufferNeg.seek(0);
        const bytesNeg = bufferNeg.getBytes(2);
        // -1 => 0xFFFF, little‑endian bytes both 0xFF
        assert.strictEqual(bytesNeg.charCodeAt(0), 0xFF);
        assert.strictEqual(bytesNeg.charCodeAt(1), 0xFF);

        done();
    });
});