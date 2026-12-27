let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.putInt24Le', function (done) {
    // Create a new ByteBuffer (which uses DataBuffer internally)
    const buf = new node_forge.util.ByteBuffer();

    // Value to write: 0x112233 (24‑bit integer)
    const value = 0x112233;

    // Write the integer in little‑endian order
    buf.putInt24Le(value);

    // Verify that the write pointer advanced by exactly 3 bytes
    // (length() returns the number of unread bytes, which is still 3 here)
    assert.strictEqual(buf.length(), 3, 'buffer length should be 3 after writing a 24‑bit integer');

    // Read back the three bytes we just wrote
    const bytes = buf.getBytes(3);

    // Verify the byte order is little‑endian: 0x33, 0x22, 0x11
    assert.strictEqual(bytes.charCodeAt(0), 0x33, 'least‑significant byte should be 0x33');
    assert.strictEqual(bytes.charCodeAt(1), 0x22, 'middle byte should be 0x22');
    assert.strictEqual(bytes.charCodeAt(2), 0x11, 'most‑significant byte should be 0x11');

    done();
  });
});