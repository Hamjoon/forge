let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.toHex', function(done) {
        // Create a DataBuffer and populate it with known bytes
        const buffer = node_forge.util.createBuffer();
        buffer.putByte(0x00);
        buffer.putByte(0xFF);
        buffer.putByte(0x10);
        buffer.putByte(0xAB);

        // Convert the buffer to a hex string
        const hex = buffer.toHex();

        // Expected hex representation (lower‑case)
        const expected = '00ff10ab';

        // Verify that the output matches the expected value
        assert.strictEqual(hex, expected, `Hex output should be ${expected}`);

        done();
    });
});