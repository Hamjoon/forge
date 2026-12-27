let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.toHex', function(done) {
        // Create an empty ByteBuffer and verify toHex returns an empty string
        const emptyBuf = node_forge.util.createBuffer();
        assert.strictEqual(emptyBuf.toHex(), '', 'Empty buffer should produce empty hex string');

        // Create a buffer with known byte values, including a value < 0x10 to test leading zero
        const buf = node_forge.util.createBuffer();
        buf.putByte(0x0a); // 10 decimal, should become "0a"
        buf.putByte(0xff); // 255 decimal, should become "ff"
        buf.putByte(0x00); // 0 decimal, should become "00"
        buf.putByte(0x5);  // 5 decimal, should become "05"

        // Expected hex string: "0aff0005"
        const expectedHex = '0aff0005';
        const actualHex = buf.toHex();

        assert.strictEqual(actualHex, expectedHex, `Hex conversion mismatch: expected ${expectedHex}, got ${actualHex}`);

        done();
    });
});