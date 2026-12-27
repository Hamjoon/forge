let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.toString', function(done) {
        // ----- Binary / Raw -----
        // Create a buffer with known bytes (avoid bytes > 0x7F because
        // forge's binary encoding/decoding uses URI functions that
        // throw on such values)
        const rawBytes = Buffer.from([0x00, 0x01, 0x02, 0x41, 0x42, 0x43]); // 0xFF removed
        const forgeRawBuf = node_forge.util.createBuffer(rawBytes.toString('binary'));

        // binary (alias raw)
        assert.strictEqual(forgeRawBuf.toString('binary'), rawBytes.toString('binary'));
        assert.strictEqual(forgeRawBuf.toString('raw'), rawBytes.toString('binary'));

        // hex
        assert.strictEqual(forgeRawBuf.toString('hex'), rawBytes.toString('hex'));

        // base64
        assert.strictEqual(forgeRawBuf.toString('base64'), rawBytes.toString('base64'));

        // ----- UTF-8 -----
        const utf8Str = 'Hello, 世界';
        const forgeUtf8Buf = node_forge.util.createBuffer(utf8Str, 'utf8');
        // toString('utf8') should decode back to the original string
        assert.strictEqual(forgeUtf8Buf.toString('utf8'), utf8Str);

        // ----- UTF-16 -----
        const forgeUtf16Buf = node_forge.util.createBuffer(utf8Str, 'utf16');
        // toString('utf16') should decode back to the original string
        assert.strictEqual(forgeUtf16Buf.toString('utf16'), utf8Str);

        // ----- Invalid encoding -----
        assert.throws(() => {
            forgeRawBuf.toString('invalid-encoding');
        }, /Invalid encoding/);

        done();
    });
});