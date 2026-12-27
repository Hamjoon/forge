let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putInt32', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Test a positive 32‑bit integer (big‑endian representation)
        let bufPos = new ByteBuffer();
        bufPos.putInt32(0x01020304);
        assert.strictEqual(bufPos.toHex(), '01020304', 'Positive int32 should be encoded as 01020304');

        // Test a negative 32‑bit integer (two's complement)
        let bufNeg = new ByteBuffer();
        bufNeg.putInt32(-1);
        assert.strictEqual(bufNeg.toHex(), 'ffffffff', 'Negative int32 -1 should be encoded as ffffffff');

        done();
    });
});