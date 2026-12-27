let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getInt32', function(done) {
        // Positive 32‑bit integer
        const posVal = 0x01020304; // 16909060
        let bufPos = new node_forge.util.ByteBuffer();
        bufPos.putInt32(posVal);
        bufPos.seek(0);
        const readPos = bufPos.getInt32();
        assert.strictEqual(readPos, posVal, 'Positive int32 should be read correctly');

        // Negative 32‑bit integer
        const negVal = -123456789;
        let bufNeg = new node_forge.util.ByteBuffer();
        bufNeg.putInt32(negVal);
        bufNeg.seek(0);
        const readNeg = bufNeg.getInt32();
        assert.strictEqual(readNeg, negVal, 'Negative int32 should be read correctly');

        done();
    });
});