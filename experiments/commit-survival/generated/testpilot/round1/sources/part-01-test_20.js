let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.ByteBuffer.prototype.getInt32Le', function (done) {
    // Create a ByteBuffer and write known little‑endian 32‑bit values
    const bb = new forge.util.ByteBuffer();

    // Write 0x01020304 in little‑endian order (bytes: 04 03 02 01)
    bb.putByte(0x04);
    bb.putByte(0x03);
    bb.putByte(0x02);
    bb.putByte(0x01);

    // Write -1 as 0xFFFFFFFF (bytes: FF FF FF FF)
    bb.putByte(0xFF);
    bb.putByte(0xFF);
    bb.putByte(0xFF);
    bb.putByte(0xFF);

    // Reset the read pointer to the start of the buffer.
    // `seek` is not available in some versions of node‑forge, so we set the
    // internal read offset directly.
    bb.read = 0;

    // Read the first 32‑bit little‑endian integer
    const first = bb.getInt32Le();
    // 0x01020304 interpreted little‑endian = 0x04030201 = 67305985
    assert.strictEqual(first, 0x04030201, 'First int32 little‑endian value is incorrect');

    // Read the second 32‑bit little‑endian integer (should be -1)
    const second = bb.getInt32Le();
    assert.strictEqual(second, -1, 'Second int32 little‑endian value (negative) is incorrect');

    done();
  });
});