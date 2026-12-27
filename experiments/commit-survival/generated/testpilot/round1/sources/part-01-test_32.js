let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.toHex', function(done) {
        // Create a new ByteBuffer instance
        const ByteBuffer = node_forge.util.ByteBuffer;
        const buffer = new ByteBuffer();

        // Insert known bytes:
        // 0x0A (should become "0a")
        // 0x00 (should become "00")
        // ASCII "ABC" -> 0x41 0x42 0x43 -> "414243"
        buffer.putByte(0x0A);
        buffer.putByte(0x00);
        buffer.putBytes('ABC');

        // Expected hex string
        const expectedHex = '0a00414243';

        // Verify that toHex produces the correct string
        const actualHex = buffer.toHex();
        assert.strictEqual(actualHex, expectedHex, `Expected hex ${expectedHex} but got ${actualHex}`);

        // Additional check: after reading one byte, toHex should reflect the remaining bytes
        buffer.read = 0; // reset read pointer to start
        buffer.getByte(); // consume the first byte (0x0A)
        const expectedAfterRead = '00414243';
        const actualAfterRead = buffer.toHex();
        assert.strictEqual(actualAfterRead, expectedAfterRead, `After reading one byte, expected hex ${expectedAfterRead} but got ${actualAfterRead}`);

        done();
    });
});