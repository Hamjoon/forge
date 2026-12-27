let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putInt32', function(done) {
        // Test with a positive 32‑bit integer (big‑endian representation)
        let bufPos = node_forge.util.createBuffer();
        bufPos.putInt32(0x01020304);
        assert.strictEqual(bufPos.length(), 4, 'Buffer length should be 4 bytes after putInt32');
        assert.strictEqual(bufPos.toHex(), '01020304', 'Hex output should match big‑endian bytes of 0x01020304');

        // Test with a negative 32‑bit integer (signed two’s complement)
        let bufNeg = node_forge.util.createBuffer();
        bufNeg.putInt32(-1);
        assert.strictEqual(bufNeg.length(), 4, 'Buffer length should be 4 bytes after putInt32');
        assert.strictEqual(bufNeg.toHex(), 'ffffffff', 'Hex output should be 0xffffffff for -1');

        done();
    });
});