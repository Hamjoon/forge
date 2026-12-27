let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.putInt24', function () {
    // Helper to verify the three bytes written by putInt24
    function verify(value, expectedBytes) {
      const db = new forge.util.DataBuffer();
      db.putInt24(value);

      // write pointer should have advanced by 3 bytes
      assert.strictEqual(db.write, 3, 'write offset should be 3');

      // DataBuffer exposes its underlying Uint8Array via the .bytes() method
      const bytes = db.bytes(); // Uint8Array

      // the underlying Uint8Array should contain the expected bytes (big‑endian)
      assert.strictEqual(bytes[0], expectedBytes[0], 'byte 0 mismatch');
      assert.strictEqual(bytes[1], expectedBytes[1], 'byte 1 mismatch');
      assert.strictEqual(bytes[2], expectedBytes[2], 'byte 2 mismatch');
    }

    // Typical 24‑bit value
    verify(0x123456, [0x12, 0x34, 0x56]);

    // Maximum 24‑bit unsigned value
    verify(0xFFFFFF, [0xFF, 0xFF, 0xFF]);

    // Zero value
    verify(0x000000, [0x00, 0x00, 0x00]);
  });
});