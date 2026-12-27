let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.getInt24Le', function (done) {
    // Define test vectors: [bytes], expected signed 24‑bit little‑endian integer
    const testVectors = [
      { bytes: [0x01, 0x02, 0x03], expected: 0x030201 },          // 197121
      { bytes: [0xFF, 0xFF, 0xFF], expected: -1 },                // all bits set => -1
      { bytes: [0x00, 0x00, 0x80], expected: -0x800000 }          // sign‑bit set => -8388608
    ];

    testVectors.forEach(({ bytes, expected }) => {
      // ---- FIX: correctly create a DataBuffer from raw byte values ----
      // node-forge expects a string (binary) when creating a buffer from raw data.
      // Convert the byte array to a binary string first.
      const binaryString = bytes.map(b => String.fromCharCode(b)).join('');
      const buf = node_forge.util.createBuffer(binaryString, 'raw');
      // -----------------------------------------------------------------

      // Invoke the method under test
      const result = buf.getInt24Le();

      // Verify the result matches the expected signed 24‑bit value
      assert.strictEqual(result, expected);
    });

    done();
  });
});