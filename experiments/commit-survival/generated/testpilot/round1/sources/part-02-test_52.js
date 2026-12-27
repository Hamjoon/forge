let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putInt32', function(done) {
        // Create an empty buffer and write a known 32‑bit integer.
        const buf = node_forge.util.createBuffer();
        const ret = buf.putInt32(0x01020304);
        // putInt32 should be chainable and return the same buffer.
        assert.strictEqual(ret, buf, 'putInt32 should return the buffer for chaining');
        // Verify that the bytes were written in big‑endian order.
        assert.strictEqual(buf.toHex(), '01020304', 'Hex output should match the written int32');

        // Test a negative value (two’s complement representation).
        const bufNeg = node_forge.util.createBuffer();
        bufNeg.putInt32(-1);
        assert.strictEqual(bufNeg.toHex(), 'ffffffff', 'Negative int32 should be written as two\'s complement');

        done();
    });
});