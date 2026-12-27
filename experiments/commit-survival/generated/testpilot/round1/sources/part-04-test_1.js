let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.length', function(done) {
        // Create a new ByteBuffer
        const buffer = new node_forge.util.ByteBuffer();

        // Initially the length should be 0
        assert.strictEqual(buffer.length(), 0, 'Initial length should be 0');

        // Add some data: 1 byte + 3 bytes = 4 total
        buffer.putByte(0x01);
        buffer.putBytes('abc');
        assert.strictEqual(buffer.length(), 4, 'Length after writing 4 bytes should be 4');

        // Read one byte, advancing the read pointer
        const firstByte = buffer.getByte();
        assert.strictEqual(firstByte, 0x01, 'First byte should match what was written');
        assert.strictEqual(buffer.length(), 3, 'Length after reading 1 byte should be 3');

        // Read two more bytes
        const nextTwo = buffer.getBytes(2);
        assert.strictEqual(nextTwo, 'ab', 'Next two bytes should be "ab"');
        assert.strictEqual(buffer.length(), 1, 'Length after reading 3 bytes total should be 1');

        // Read the remaining byte
        const lastByte = buffer.getByte();
        assert.strictEqual(lastByte, 0x63, 'Last byte should be the ASCII code for "c"');
        assert.strictEqual(buffer.length(), 0, 'Length after reading all bytes should be 0');

        done();
    });
});