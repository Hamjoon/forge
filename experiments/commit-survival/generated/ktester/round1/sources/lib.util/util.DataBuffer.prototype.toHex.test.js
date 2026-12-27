const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.toHex', function () {
  // No global setup/teardown needed.

  it('should return an empty string for an empty buffer', function () {
    const emptyBuffer = new node_forge.util.DataBuffer();
    const hex = emptyBuffer.toHex();
    assert.strictEqual(hex, '');
  });

  it('should correctly convert a buffer with known bytes to hex', function () {
    // Create a DataBuffer directly from a Uint8Array.
    const buf = new node_forge.util.DataBuffer(new Uint8Array([0x00, 0x0F, 0x10, 0xFF]));
    const hex = buf.toHex();
    assert.strictEqual(hex, '000f10ff');
  });

  it('should respect the read pointer when converting to hex', function () {
    // Initialise the buffer with four bytes.
    const buf = new node_forge.util.DataBuffer(new Uint8Array([0xAA, 0xBB, 0xCC, 0xDD]));

    // Consume the first two bytes.
    const first = buf.getByte();   // signed byte: -86
    const second = buf.getByte();  // signed byte: -69
    // Verify that the signed values match what getByte returns.
    assert.strictEqual(first, -86);
    assert.strictEqual(second, -69);

    // toHex should now only include the remaining bytes (0xCC, 0xDD).
    const hex = buf.toHex();
    assert.strictEqual(hex, 'ccdd');
  });

  it('should handle buffers created from a Uint8Array', function () {
    const arr = new Uint8Array([0x12, 0x34, 0x56]);
    const bufFromArray = new node_forge.util.DataBuffer(arr);
    const hex = bufFromArray.toHex();
    assert.strictEqual(hex, '123456');
  });
});
