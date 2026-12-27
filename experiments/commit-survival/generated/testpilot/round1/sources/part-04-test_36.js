let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer (via createBuffer) length', function (done) {
    // Use the public API to create a buffer – this works across all forge versions
    const createBuffer = node_forge.util.createBuffer;

    // Empty buffer should have length 0
    const emptyBuf = createBuffer('');
    assert.strictEqual(emptyBuf.length(), 0, 'Empty buffer length should be 0');

    // Simple ASCII string
    const helloBuf = createBuffer('hello', 'utf8');
    assert.strictEqual(helloBuf.length(), 5, 'Buffer length for "hello" should be 5');

    // String with known byte values (binary string)
    // Using a binary string where each character represents a single byte
    const binaryString = String.fromCharCode(0x00, 0xFF, 0x7F, 0x80);
    const binaryBuf = createBuffer(binaryString, 'binary');
    assert.strictEqual(binaryBuf.length(), 4, 'Binary buffer length should match number of bytes');

    done();
  });
});