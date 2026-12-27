let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getInt32Le', function(done) {
        // Helper to create a ByteBuffer with given byte values
        function makeBuffer(bytes) {
            const buf = new node_forge.util.ByteBuffer();
            bytes.forEach(b => buf.putByte(b));
            // reset read pointer to start
            buf.read = 0;
            return buf;
        }

        // Test 1: simple little‑endian value 0x04030201 => 67305985
        const buf1 = makeBuffer([0x01, 0x02, 0x03, 0x04]);
        const val1 = buf1.getInt32Le();
        assert.strictEqual(val1, 67305985, 'Incorrect little‑endian integer');
        assert.strictEqual(buf1.read, 4, 'Read pointer not advanced correctly');

        // Test 2: all bytes 0xFF should produce -1 (signed 32‑bit)
        const buf2 = makeBuffer([0xFF, 0xFF, 0xFF, 0xFF]);
        const val2 = buf2.getInt32Le();
        assert.strictEqual(val2, -1, 'All‑FF bytes should yield -1');
        assert.strictEqual(buf2.read, 4, 'Read pointer not advanced correctly for second buffer');

        done();
    });
});