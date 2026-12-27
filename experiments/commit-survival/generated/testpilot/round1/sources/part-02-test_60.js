let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.getInt24', function (done) {
    // Helper to create a buffer with the given byte values
    function makeBuffer(bytes) {
      const buf = forge.util.createBuffer();
      bytes.forEach(b => buf.putByte(b));
      return buf;
    }

    // Helper to compute the signed 24‑bit integer from a byte array
    function int24FromBytes(bytes) {
      // combine the three bytes
      let v = (bytes[0] << 16) | (bytes[1] << 8) | bytes[2];
      // sign‑extend if the sign‑bit (0x800000) is set
      if (v & 0x800000) {
        v = v - 0x1000000;
      }
      return v;
    }

    // Test 1: simple positive value 0x010203 => 66051
    const bytes1 = [0x01, 0x02, 0x03];
    const buf1 = makeBuffer(bytes1);
    const val1 = buf1.getInt24(); // uses DataBuffer.prototype.getInt24 internally
    assert.strictEqual(val1, int24FromBytes(bytes1),
      'getInt24 should return 0x010203 for bytes [01,02,03]');
    // read pointer should have advanced by 3
    assert.strictEqual(buf1.read, 3,
      'read pointer should advance by 3 after getInt24');

    // Test 2: negative 24‑bit value (0xFF,0xFF,0xFF)
    const bytes2 = [0xFF, 0xFF, 0xFF];
    const buf2 = makeBuffer(bytes2);
    const val2 = buf2.getInt24();
    const expected2 = int24FromBytes(bytes2);
    assert.strictEqual(val2, expected2,
      'getInt24 should match manual calculation for bytes [FF,FF,FF]');
    assert.strictEqual(buf2.read, 3,
      'read pointer should advance by 3 after getInt24 on negative bytes');

    // Test 3: mixed sign bytes (0x80,0x00,0x01) => should handle sign correctly
    const bytes3 = [0x80, 0x00, 0x01];
    const buf3 = makeBuffer(bytes3);
    const val3 = buf3.getInt24();
    const expected3 = int24FromBytes(bytes3);
    assert.strictEqual(val3, expected3,
      'getInt24 should correctly compute mixed sign bytes');
    assert.strictEqual(buf3.read, 3,
      'read pointer should advance by 3 after getInt24 on mixed bytes');

    done();
  });
});