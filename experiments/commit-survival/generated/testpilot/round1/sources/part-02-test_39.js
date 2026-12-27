let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.ByteBuffer.prototype.toString', function () {
    // Create a ByteBuffer and put known bytes into it
    const bb = forge.util.createBuffer();
    bb.putByte(0xCA);
    bb.putByte(0xFE);

    // Expected binary string (Node's Buffer with same bytes)
    const expectedBinary = Buffer.from([0xCA, 0xFE]).toString('binary');

    // Verify that toString returns the exact binary representation
    // NOTE: specify the 'binary' encoding – the default UTF‑8 conversion throws
    // “URI malformed” for non‑ASCII bytes.
    assert.strictEqual(
      bb.toString('binary'),
      expectedBinary,
      'ByteBuffer.toString() should match binary string'
    );

    // Also verify that creating a ByteBuffer from a binary string preserves the value
    const nodeBuf = Buffer.from('CAFE', 'hex');
    const forgeBuf = forge.util.createBuffer(nodeBuf.toString('binary'));
    assert.strictEqual(
      forgeBuf.toString('binary'),
      nodeBuf.toString('binary'),
      'ByteBuffer created from binary string should round‑trip correctly'
    );
  });
});