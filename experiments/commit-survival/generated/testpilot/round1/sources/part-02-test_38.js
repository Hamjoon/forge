let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.toString', function(done) {
        // Create a ByteBuffer and put known bytes into it
        const bb = node_forge.util.createBuffer();
        bb.putByte(0xCA);
        bb.putByte(0xFE);

        // Expected binary string (Node's Buffer with same bytes)
        const expectedBinary = Buffer.from([0xCA, 0xFE]).toString('binary');

        // Verify that toString returns the exact binary representation
        assert.strictEqual(bb.toString(), expectedBinary, 'ByteBuffer.toString() should match binary string');

        // Also verify that creating a ByteBuffer from a binary string preserves the value
        const nodeBuf = Buffer.from('CAFE', 'hex');
        const forgeBuf = node_forge.util.createBuffer(nodeBuf.toString('binary'));
        assert.strictEqual(forgeBuf.toString(), nodeBuf.toString('binary'), 'ByteBuffer created from binary string should round‑trip correctly');

        done();
    });
});