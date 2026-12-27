const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

/**
 * Helper that creates a ByteStringBuffer from a hex string.
 * The returned buffer is a ByteStringBuffer (alias for ByteBuffer).
 */
function bufferFromHex(hex) {
  const buf = util.createBuffer(); // creates a ByteStringBuffer
  if (hex) {
    // `hexToBytes` returns a binary‑encoded string suitable for putBytes
    buf.putBytes(util.hexToBytes(hex));
  }
  return buf;
}

/**
 * Writes a signed integer to the supplied buffer and reads it back.
 * This is used by several tests to verify round‑trip behaviour.
 */
function writeAndReadSigned(buf, value, bits) {
  buf.putSignedInt(value, bits);
  // The read pointer is still at the start, so we can read the value back
  return buf.getSignedInt(bits);
}

describe('util.ByteBuffer.prototype.getSignedInt', function () {
  // The buffer instance used in each test
  let buf;

  beforeEach(function () {
    // create a fresh ByteBuffer (alias for ByteStringBuffer)
    buf = util.createBuffer();
  });

  afterEach(function () {
    // clear the buffer (good practice, though we recreate it each time)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Positive values for each supported bit size
  const positiveTests = [
    { bits: 8,  value: 0 },
    { bits: 8,  value: 127 },
    { bits: 16, value: 0 },
    { bits: 16, value: 32767 },
    { bits: 24, value: 0 },
    { bits: 24, value: 8388607 },
    { bits: 32, value: 0 },
    { bits: 32, value: 2147483647 }
  ];

  // Negative values for each supported bit size
  const negativeTests = [
    { bits: 8,  value: -1 },
    { bits: 8,  value: -128 },
    { bits: 16, value: -1 },
    { bits: 16, value: -32768 },
    { bits: 24, value: -1 },
    { bits: 24, value: -8388608 },
    { bits: 32, value: -1 },
    { bits: 32, value: -2147483648 }
  ];

  positiveTests.forEach(({ bits, value }) => {
    it(`should correctly read back positive ${bits}-bit integer ${value}`, function () {
      const read = writeAndReadSigned(buf, value, bits);
      assert.strictEqual(read, value);
    });
  });

  negativeTests.forEach(({ bits, value }) => {
    it(`should correctly read back negative ${bits}-bit integer ${value}`, function () {
      const read = writeAndReadSigned(buf, value, bits);
      assert.strictEqual(read, value);
    });
  });

  // Verify two’s‑complement wrap‑around for values just outside the signed range
  it('should wrap around correctly for out‑of‑range positive value (8‑bit)', function () {
    // 128 is one more than the max signed 8‑bit (127); it should be interpreted as -128
    const read = writeAndReadSigned(buf, 128, 8);
    assert.strictEqual(read, -128);
  });

  it('should wrap around correctly for out‑of‑range negative value (8‑bit)', function () {
    // -129 is one less than the min signed 8‑bit (-128); it should be interpreted as 127
    const read = writeAndReadSigned(buf, -129, 8);
    assert.strictEqual(read, 127);
  });

  // Invalid bit size should cause an exception
  it('should throw an error for unsupported bit size (7)', function () {
    assert.throws(() => {
      buf.getSignedInt(7);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should throw an error when bit size is a string ("8")', function () {
    assert.throws(() => {
      buf.getSignedInt('8');
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should throw an error for bit size 0', function () {
    assert.throws(() => {
      buf.getSignedInt(0);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should throw an error for negative bit size (-8)', function () {
    assert.throws(() => {
      buf.getSignedInt(-8);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should return NaN when reading from an empty buffer', function () {
    const empty = util.createBuffer(); // no bytes added
    const read = empty.getSignedInt(8);
    assert.ok(Number.isNaN(read));
  });

  it('should return NaN when there are not enough bytes for the requested size', function () {
    const small = bufferFromHex('01'); // only 1 byte
    const read = small.getSignedInt(16);
    assert.ok(Number.isNaN(read));
  });

  it('should advance pointer correctly when reading two 16‑bit signed ints sequentially', function () {
    const seq = bufferFromHex('01020304'); // 0x01 0x02 0x03 0x04
    const first = seq.getSignedInt(16);   // reads 0x0102 -> 258
    const second = seq.getSignedInt(16);  // reads 0x0304 -> 772
    assert.strictEqual(first, 258);
    assert.strictEqual(second, 772);
  });

  it('should advance pointer after an 8‑bit read followed by a 16‑bit read', function () {
    const combo = bufferFromHex('010203'); // 0x01 0x02 0x03
    const first = combo.getSignedInt(8);   // reads 0x01 -> 1
    const second = combo.getSignedInt(16); // reads 0x0203 -> 515
    assert.strictEqual(first, 1);
    assert.strictEqual(second, 515);
  });

  it('should have read pointer at the expected offset after the two reads above', function () {
    const combo = bufferFromHex('010203'); // 0x01 0x02 0x03
    combo.getSignedInt(8);   // consume first byte
    combo.getSignedInt(16);  // consume next two bytes
    assert.strictEqual(combo.read, 3); // all three bytes consumed
  });
});
