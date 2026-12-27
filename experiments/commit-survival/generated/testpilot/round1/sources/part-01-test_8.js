let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.putInt16Le', function(done) {
    // Test with a positive value
    let buffer = new node_forge.util.ByteBuffer();
    // putInt16Le should return the buffer itself (for chaining)
    let ret = buffer.putInt16Le(0x1234);
    assert.strictEqual(ret, buffer, 'putInt16Le should return the buffer for chaining');
    // Little‑endian: low byte first (0x34) then high byte (0x12)
    assert.strictEqual(buffer.toHex(), '3412', '0x1234 should be encoded as 34 12 in little‑endian');

    // Test with a negative value (should be treated as 16‑bit unsigned)
    buffer = new node_forge.util.ByteBuffer();
    buffer.putInt16Le(-1); // 0xFFFF
    assert.strictEqual(buffer.toHex(), 'ffff', '-1 should be encoded as ff ff in little‑endian');

    // Verify the buffer length is exactly 2 bytes
    assert.strictEqual(buffer.bytes().length, 2, 'Buffer length should be 2 after putting one int16');

    done();
  });
});