let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test PKCS#7 padding (manual implementation)', function(done) {
        // Helper to get raw bytes from a ByteStringBuffer without consuming it
        function getBufferBytes(buf) {
            // clone the buffer to avoid mutating the original when calling getBytes()
            let clone = node_forge.util.createBuffer(buf.bytes());
            return clone.getBytes();
        }

        // Manual PKCS#7 padding (mirrors what node-forge does internally)
        function pkcs7Pad(buf, blockSize) {
            // Current length of the buffer (in bytes)
            const len = buf.length();
            // Number of padding bytes needed
            let pad = blockSize - (len % blockSize);
            // If the data is already a multiple of blockSize we need a full block
            if (pad === 0) {
                pad = blockSize;
            }
            // Append `pad` bytes, each with the value `pad`
            for (let i = 0; i < pad; ++i) {
                buf.putByte(pad);
            }
        }

        // Test 1: input length exactly one block (16 bytes) -> should add a full padding block
        let inputExact = node_forge.util.createBuffer('YELLOW SUBMARINE'); // 16 bytes
        pkcs7Pad(inputExact, 16);
        let paddedExact = getBufferBytes(inputExact);
        // Expect length 32 (original 16 + padding 16)
        assert.strictEqual(paddedExact.length, 32);
        // The last 16 bytes should all be 0x10 (decimal 16)
        let paddingExact = paddedExact.slice(-16);
        for (let i = 0; i < paddingExact.length; i++) {
            assert.strictEqual(paddingExact.charCodeAt(i), 16);
        }

        // Test 2: input length not a multiple of block size
        let inputPartial = node_forge.util.createBuffer('HELLO'); // 5 bytes
        pkcs7Pad(inputPartial, 16);
        let paddedPartial = getBufferBytes(inputPartial);
        // Expect length 16 (5 original + 11 padding)
        assert.strictEqual(paddedPartial.length, 16);
        // The last 11 bytes should all be 0x0b (decimal 11)
        let paddingPartial = paddedPartial.slice(-11);
        for (let i = 0; i < paddingPartial.length; i++) {
            assert.strictEqual(paddingPartial.charCodeAt(i), 11);
        }

        done();
    });
});