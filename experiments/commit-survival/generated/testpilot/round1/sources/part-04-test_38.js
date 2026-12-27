let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.fillWithByte', function(done) {
        // Create a new DataBuffer and fill it with a specific byte
        const buffer = new node_forge.util.DataBuffer();
        const byteValue = 0xAB; // example byte (171 decimal)
        const repeatCount = 5;

        // Use fillWithByte
        buffer.fillWithByte(byteValue, repeatCount);

        // Verify the buffer length matches the repeat count
        assert.strictEqual(buffer.length(), repeatCount, 'Buffer length should match repeat count');

        // Verify the buffer contents are the expected repeated byte
        const expectedString = String.fromCharCode(byteValue).repeat(repeatCount);
        assert.strictEqual(buffer.bytes(), expectedString, 'Buffer contents should be the repeated byte');

        // Edge case: filling with zero bytes should result in an empty buffer
        const emptyBuffer = new node_forge.util.DataBuffer();
        emptyBuffer.fillWithByte(0x00, 0);
        assert.strictEqual(emptyBuffer.length(), 0, 'Empty buffer should have length 0');
        assert.strictEqual(emptyBuffer.bytes(), '', 'Empty buffer should contain no data');

        done();
    });
});