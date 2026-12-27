let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.createBuffer', function(done) {
    // 1. Empty buffer (no arguments) should have length 0
    const emptyBuf = node_forge.util.createBuffer();
    assert.strictEqual(emptyBuf.length(), 0, 'Empty buffer should have length 0');

    // 2. UTF-8 encoding: the input string should be UTF-8 encoded inside the ByteBuffer
    const utf8String = 'héllo 🌍';
    const forgeUtf8Buf = node_forge.util.createBuffer(utf8String, 'utf8');
    // Node's Buffer can give us the expected binary string representation
    const expectedUtf8Binary = Buffer.from(utf8String, 'utf8').toString('binary');
    assert.strictEqual(
      forgeUtf8Buf.getBytes(),
      expectedUtf8Binary,
      'UTF-8 encoded buffer does not match expected binary representation'
    );

    // 3. Raw binary input (e.g., from a Node Buffer) should be stored unchanged
    const nodeBuf = Buffer.from('CAFE', 'hex'); // binary: 0xCA 0xFE
    const forgeRawBuf = node_forge.util.createBuffer(nodeBuf.toString('binary'));
    const expectedRawBinary = nodeBuf.toString('binary');
    assert.strictEqual(
      forgeRawBuf.getBytes(),
      expectedRawBinary,
      'Raw binary buffer does not match the original binary data'
    );

    done();
  });
});