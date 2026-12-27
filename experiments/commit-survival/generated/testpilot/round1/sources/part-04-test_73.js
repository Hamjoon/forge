let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.createBuffer', function(done) {
    // 1. Empty buffer
    const empty = node_forge.util.createBuffer();
    assert.strictEqual(empty.length(), 0, 'Empty buffer should have length 0');

    // 2. Buffer from UTF‑8 string
    const utf8Str = 'hello';
    const utf8Buf = node_forge.util.createBuffer(utf8Str, 'utf8');
    assert.strictEqual(utf8Buf.length(), utf8Str.length, 'UTF‑8 buffer length mismatch');
    assert.strictEqual(utf8Buf.getBytes(), utf8Str, 'UTF‑8 buffer content mismatch');

    // 3. Buffer from binary string
    const binaryStr = '\x00\xFF';
    const binaryBuf = node_forge.util.createBuffer(binaryStr, 'binary');
    assert.strictEqual(binaryBuf.length(), 2, 'Binary buffer length should be 2');
    assert.strictEqual(binaryBuf.getBytes(), binaryStr, 'Binary buffer content mismatch');

    // 4. Buffer from a Node.js Buffer (hex → binary conversion)
    const nodeBuf = Buffer.from('CAFE', 'hex');
    const forgeBuf = node_forge.util.createBuffer(nodeBuf.toString('binary'));
    assert.strictEqual(forgeBuf.toHex(), 'cafe', 'Converted buffer hex representation mismatch');

    done();
  });
});