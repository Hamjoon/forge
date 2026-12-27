let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.toHex', function(done) {
        // 1. Verify conversion of a known byte sequence
        var buf = node_forge.util.createBuffer();
        // put a few arbitrary bytes
        buf.putByte(0x00);
        buf.putByte(0x01);
        buf.putByte(0xAB);
        buf.putByte(0xCD);
        buf.putByte(0xEF);
        var hex = buf.toHex();
        // Expected hex string (lower‑case, no prefix)
        assert.strictEqual(hex, '0001abcdef');

        // 2. Verify conversion of a UTF‑8 string
        var strBuf = node_forge.util.createBuffer('test', 'utf8');
        assert.strictEqual(strBuf.toHex(), '74657374'); // "test" => 74 65 73 74

        // 3. Verify that an empty buffer yields an empty string
        var empty = node_forge.util.createBuffer();
        assert.strictEqual(empty.toHex(), '');

        done();
    });
});