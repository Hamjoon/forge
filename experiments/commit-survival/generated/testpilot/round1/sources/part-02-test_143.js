let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cbc.prototype.pad', function(done) {
        // Helper to get raw bytes from a ByteStringBuffer without consuming it
        function getBufferBytes(buf) {
            // clone the buffer to avoid mutating the original when calling getBytes()
            let clone = node_forge.util.createBuffer(buf.bytes());
            return clone.getBytes();
        }

        // Test 1: input length exactly one block (16 bytes) -> should add a full padding block
        let inputExact = node_forge.util.createBuffer('YELLOW SUBMARINE'); // 16 bytes
        node_forge.cipher.modes.cbc.prototype.pad(inputExact, {blockSize: 16});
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
        node_forge.cipher.modes.cbc.prototype.pad(inputPartial, {blockSize: 16});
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