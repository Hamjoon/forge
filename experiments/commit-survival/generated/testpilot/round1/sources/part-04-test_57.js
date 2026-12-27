let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.getSignedInt', function(done) {
        // 1‑byte signed integer (0xFF => -1)
        let buf1 = node_forge.util.createBuffer();
        buf1.putByte(0xFF);
        assert.strictEqual(buf1.getSignedInt(1), -1);

        // 2‑byte signed positive integer (0x7F, 0xFF => 32767)
        let buf2 = node_forge.util.createBuffer();
        buf2.putByte(0x7F);
        buf2.putByte(0xFF);
        assert.strictEqual(buf2.getSignedInt(2), 32767);

        // 2‑byte signed negative integer (0x80, 0x00 => -32768)
        let buf3 = node_forge.util.createBuffer();
        buf3.putByte(0x80);
        buf3.putByte(0x00);
        assert.strictEqual(buf3.getSignedInt(2), -32768);

        // 3‑byte signed negative integer (0xFF, 0xFF, 0xFF => -1)
        let buf4 = node_forge.util.createBuffer();
        buf4.putByte(0xFF);
        buf4.putByte(0xFF);
        buf4.putByte(0xFF);
        assert.strictEqual(buf4.getSignedInt(3), -1);

        // Sequential reads: first 1 byte, then 2 bytes
        let buf5 = node_forge.util.createBuffer();
        buf5.putByte(0xFF); // -1 (1‑byte)
        buf5.putByte(0xFF);
        buf5.putByte(0xFF); // -1 (2‑byte)
        assert.strictEqual(buf5.getSignedInt(1), -1);
        assert.strictEqual(buf5.getSignedInt(2), -1);

        done();
    });
});