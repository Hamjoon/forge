let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putInt', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Default 4-byte integer (big‑endian)
        let buf = new ByteBuffer();
        buf.putInt(0x01020304);
        assert.strictEqual(buf.toHex(), '01020304');

        // Explicit 2‑byte integer
        buf = new ByteBuffer();
        buf.putInt(0xABCD, 2);
        assert.strictEqual(buf.toHex(), 'abcd');

        // Negative integer should be written as two's complement
        buf = new ByteBuffer();
        buf.putInt(-1, 4);
        assert.strictEqual(buf.toHex(), 'ffffffff');

        done();
    });
});