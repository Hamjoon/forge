let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getInt16', function(done) {
        // Prepare a ByteBuffer with known 4 bytes: 0x12, 0x34, 0xAB, 0xCD
        const data = String.fromCharCode(0x12, 0x34, 0xAB, 0xCD);
        const buffer = new node_forge.util.ByteBuffer(data);

        // First getInt16 should read 0x12, 0x34
        const first = buffer.getInt16();
        const expectedFirst = (0x12 << 8) ^ 0x34; // 0x1234
        assert.strictEqual(first, expectedFirst, 'First int16 value is incorrect');

        // Second getInt16 should read 0xAB, 0xCD
        const second = buffer.getInt16();
        const expectedSecond = (0xAB << 8) ^ 0xCD; // 0xABCD
        assert.strictEqual(second, expectedSecond, 'Second int16 value is incorrect');

        // Ensure the read pointer has advanced by 4 bytes total
        assert.strictEqual(buffer.read, 4, 'Read pointer should be at position 4 after two reads');

        done();
    });
});