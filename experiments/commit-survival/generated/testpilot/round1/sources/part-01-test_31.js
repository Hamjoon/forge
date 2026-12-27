let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.toHex', function(done) {
        // Create a ByteBuffer from a known UTF‑8 string
        const strBuffer = node_forge.util.createBuffer('ABCD', 'utf8');
        // "ABCD" in ASCII/UTF‑8 is 0x41 0x42 0x43 0x44
        const expectedHexFromString = '41424344';
        assert.strictEqual(strBuffer.toHex(), expectedHexFromString, 'Hex conversion of string buffer failed');

        // Create a ByteBuffer manually and insert raw bytes
        const rawBuffer = new node_forge.util.ByteBuffer();
        rawBuffer.putByte(0x01);
        rawBuffer.putByte(0xFF);
        rawBuffer.putByte(0x00);
        rawBuffer.putByte(0x7A);
        // Expected hex representation: 01ff007a
        const expectedHexFromRaw = '01ff007a';
        assert.strictEqual(rawBuffer.toHex(), expectedHexFromRaw, 'Hex conversion of raw buffer failed');

        done();
    });
});