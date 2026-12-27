const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt', function () {
  let buf;

  // Helper to create a binary‑encoded string from byte values
  function bytesToString(...bytes) {
    return String.fromCharCode.apply(null, bytes);
  }

  // Helper to create a ByteBuffer from an array of byte values
  function makeBuffer(byteArray) {
    return new node_forge.util.ByteBuffer(bytesToString(...byteArray));
  }

  // Test cases for the “supported bit sizes” test
  const validCases = [
    {
      description: '8‑bit read',
      bytes: [0x7F],
      n: 8,
      expected: 0x7F
    },
    {
      description: '16‑bit read (big‑endian)',
      bytes: [0x01, 0x02],
      n: 16,
      expected: 0x0102
    },
    {
      description: '24‑bit read (big‑endian)',
      bytes: [0x01, 0x02, 0x03],
      n: 24,
      expected: 0x010203
    },
    {
      description: '32‑bit read (big‑endian)',
      bytes: [0x01, 0x02, 0x03, 0x04],
      n: 32,
      expected: 0x01020304
    }
  ];

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Buffer contains: 0x01 0x02 0x03 0x04 0x05 0xFF 0x80
    const raw = bytesToString(0x01, 0x02, 0x03, 0x04, 0x05, 0xFF, 0x80);
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer(raw);
  });

  afterEach(function () {
    // Release reference for GC; not strictly necessary but keeps tests clean
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should read an 8‑bit integer correctly and advance the read pointer', function () {
    const val = buf.getInt(8);
    assert.strictEqual(val, 0x01, 'First byte should be 0x01');
    // next read should be the second byte
    const next = buf.getInt(8);
    assert.strictEqual(next, 0x02, 'Second byte should be 0x02');
  });

  it('should read a 16‑bit big‑endian integer correctly', function () {
    const val = buf.getInt(16);
    // 0x01 0x02 => 0x0102 = 258
    assert.strictEqual(val, 0x0102);
    // read pointer now at third byte
    const remaining = buf.getInt(8);
    assert.strictEqual(remaining, 0x03);
  });

  it('should read a 24‑bit big‑endian integer correctly', function () {
    const val = buf.getInt(24);
    // 0x01 0x02 0x03 => 0x010203 = 66051
    assert.strictEqual(val, 0x010203);
    // next byte should be 0x04
    assert.strictEqual(buf.getInt(8), 0x04);
  });

  it('should read a 32‑bit big‑endian integer correctly', function () {
    const val = buf.getInt(32);
    // 0x01 0x02 0x03 0x04 => 0x01020304 = 16909060
    assert.strictEqual(val, 0x01020304);
    // next byte should be 0x05
    assert.strictEqual(buf.getInt(8), 0x05);
  });

  it('should correctly handle signed values when used via getSignedInt (indirect test)', function () {
    // Create a new buffer with a negative 8‑bit value (two’s complement)
    const signedBuf = new node_forge.util.ByteBuffer(bytesToString(0xFF)); // -1 in signed 8‑bit
    const signed = signedBuf.getSignedInt(8);
    assert.strictEqual(signed, -1);
  });

  it('should throw an error for unsupported bit sizes', function () {
    assert.throws(() => {
      buf.getInt(12); // 12 is not allowed
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should advance the read pointer correctly across multiple calls', function () {
    // Read 16 bits, then 8 bits, then 24 bits
    const first = buf.getInt(16); // 0x0102
    const second = buf.getInt(8); // 0x03
    const third = buf.getInt(24); // reads 0x04 0x05 0xFF => 0x0405FF
    assert.strictEqual(first, 0x0102);
    assert.strictEqual(second, 0x03);
    assert.strictEqual(third, 0x0405FF);
    // Only one byte (0x80) should remain
    assert.strictEqual(buf.getInt(8), 0x80);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly read supported bit sizes (8, 16, 24, 32)', function () {
    validCases.forEach(function (tc) {
      const localBuf = makeBuffer(tc.bytes);
      const val = localBuf.getInt(tc.n);
      assert.strictEqual(val, tc.expected, tc.description);
    });
  });

  it('should return NaN when not enough bytes are available', function () {
    // a) Request 16 bits but buffer has only 1 byte.
    const oneByteBuf = makeBuffer([0x01]);
    const result16 = oneByteBuf.getInt(16);
    assert.ok(Number.isNaN(result16), 'result should be NaN when reading 16‑bit from 1‑byte buffer');

    // b) Request 24 bits but buffer has only 2 bytes.
    const twoByteBuf = makeBuffer([0x01, 0x02]);
    const result24 = twoByteBuf.getInt(24);
    assert.ok(Number.isNaN(result24), 'result should be NaN when reading 24‑bit from 2‑byte buffer');
  });

  it('should correctly interpret signed integers via getSignedInt (indirect test)', function () {
    const signedBuf = makeBuffer([0xFF]); // 0xFF = -1 in signed 8‑bit two’s complement
    const signed = signedBuf.getSignedInt(8);
    assert.strictEqual(signed, -1, '0xFF interpreted as signed 8‑bit should be -1');
  });
});
