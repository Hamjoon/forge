let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.toHex', function(done) {
        // Empty buffer should produce an empty string
        const emptyBuf = node_forge.util.createBuffer();
        assert.strictEqual(emptyBuf.toHex(), '');

        // Buffer with known bytes – test leading zeros and normal bytes
        const buf = node_forge.util.createBuffer();
        buf.putByte(0x00); // 0 -> "00"
        buf.putByte(0x0a); // 10 -> "0a"
        buf.putByte(0xff); // 255 -> "ff"
        buf.putByte(0x05); // 5 -> "05"
        buf.putByte(0x10); // 16 -> "10"
        // Expected hex string: "000aff0510"
        assert.strictEqual(buf.toHex(), '000aff0510');

        // Create a buffer from a hex string using forge's helper and verify round‑trip
        const originalHex = 'deadbeef';
        const bytesFromHex = node_forge.util.hexToBytes(originalHex);
        const bufFromHex = node_forge.util.createBuffer(bytesFromHex);
        assert.strictEqual(bufFromHex.toHex(), originalHex);

        done();
    });
});