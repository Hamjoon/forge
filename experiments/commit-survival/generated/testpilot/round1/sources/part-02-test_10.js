let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putInt24Le', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Positive value test
        const posVal = 0x123456; // 1193046 decimal
        let bufPos = new ByteBuffer();
        bufPos.putInt24Le(posVal);
        // Verify raw little‑endian bytes
        bufPos.seek(0);
        const rawPos = bufPos.getBytes(3);
        assert.strictEqual(rawPos.charCodeAt(0), 0x56);
        assert.strictEqual(rawPos.charCodeAt(1), 0x34);
        assert.strictEqual(rawPos.charCodeAt(2), 0x12);
        // Verify that reading back yields the same value
        bufPos.seek(0);
        const readPos = bufPos.getInt24Le();
        assert.strictEqual(readPos, posVal);

        // Negative value test (signed 24‑bit)
        const negVal = -1; // should be encoded as 0xFF,0xFF,0xFF
        let bufNeg = new ByteBuffer();
        bufNeg.putInt24Le(negVal);
        // Verify raw bytes for -1
        bufNeg.seek(0);
        const rawNeg = bufNeg.getBytes(3);
        assert.strictEqual(rawNeg.charCodeAt(0), 0xFF);
        assert.strictEqual(rawNeg.charCodeAt(1), 0xFF);
        assert.strictEqual(rawNeg.charCodeAt(2), 0xFF);
        // Verify that reading back yields the same negative value
        bufNeg.seek(0);
        const readNeg = bufNeg.getInt24Le();
        assert.strictEqual(readNeg, negVal);

        done();
    });
});