let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getInt32', function(done) {
        // Positive integer test (big‑endian 0x00000001 => 1)
        let dbPos = new node_forge.util.DataBuffer();
        dbPos.putByte(0x00);
        dbPos.putByte(0x00);
        dbPos.putByte(0x00);
        dbPos.putByte(0x01);
        let posVal = dbPos.getInt32();
        assert.strictEqual(posVal, 1, 'Expected getInt32 to return 1 for bytes 00 00 00 01');

        // Negative integer test (big‑endian 0xFFFFFFFF => -1)
        let dbNeg = new node_forge.util.DataBuffer();
        dbNeg.putByte(0xFF);
        dbNeg.putByte(0xFF);
        dbNeg.putByte(0xFF);
        dbNeg.putByte(0xFF);
        let negVal = dbNeg.getInt32();
        assert.strictEqual(negVal, -1, 'Expected getInt32 to return -1 for bytes FF FF FF FF');

        // Multi‑value sequential read test
        let dbSeq = new node_forge.util.DataBuffer();
        // First int: 0x01020304 => 16909060
        dbSeq.putByte(0x01);
        dbSeq.putByte(0x02);
        dbSeq.putByte(0x03);
        dbSeq.putByte(0x04);
        // Second int: 0x0A0B0C0D => 168496141
        dbSeq.putByte(0x0A);
        dbSeq.putByte(0x0B);
        dbSeq.putByte(0x0C);
        dbSeq.putByte(0x0D);
        let first = dbSeq.getInt32();
        let second = dbSeq.getInt32();
        assert.strictEqual(first, 0x01020304, 'First sequential int32 mismatch');
        assert.strictEqual(second, 0x0A0B0C0D, 'Second sequential int32 mismatch');

        done();
    });
});