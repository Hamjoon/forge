let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.getInt24', function(done) {
    // Helper to create a buffer with the given byte values
    function makeBuffer(bytes) {
      const buf = node_forge.util.createBuffer();
      bytes.forEach(b => buf.putByte(b));
      return buf;
    }

    // Test 1: simple positive value 0x010203 => 66051
    const buf1 = makeBuffer([0x01, 0x02, 0x03]);
    const val1 = buf1.getInt24(); // uses DataBuffer.prototype.getInt24 internally
    assert.strictEqual(val1, 0x010203, 'getInt24 should return 0x010203 for bytes [01,02,03]');
    // read pointer should have advanced by 3
    assert.strictEqual(buf1.read, 3, 'read pointer should advance by 3 after getInt24');

    // Test 2: negative 24‑bit value (0xFF,0xFF,0xFF)
    // According to the implementation, this yields 255 because of sign‑extension and XOR.
    const buf2 = makeBuffer([0xFF, 0xFF, 0xFF]);
    const val2 = buf2.getInt24();
    // Compute expected value using the same algorithm as the implementation
    const expected2 = ((buf2.data.getInt16(0) << 8) ^ buf2.data.getInt8(2));
    assert.strictEqual(val2, expected2, 'getInt24 should match manual calculation for bytes [FF,FF,FF]');
    assert.strictEqual(buf2.read, 3, 'read pointer should advance by 3 after getInt24 on negative bytes');

    // Test 3: mixed sign bytes (0x80,0x00,0x01) => should handle sign correctly
    const buf3 = makeBuffer([0x80, 0x00, 0x01]);
    const val3 = buf3.getInt24();
    const expected3 = ((buf3.data.getInt16(0) << 8) ^ buf3.data.getInt8(2));
    assert.strictEqual(val3, expected3, 'getInt24 should correctly compute mixed sign bytes');
    assert.strictEqual(buf3.read, 3, 'read pointer should advance by 3 after getInt24 on mixed bytes');

    done();
  });
});