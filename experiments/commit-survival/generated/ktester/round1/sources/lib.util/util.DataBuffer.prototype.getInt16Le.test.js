const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that creates a DataBuffer pre‑filled with the supplied byte values.
 *
 * @param {number[]} bytes - Array of byte values (0‑255).
 * @param {Object} [options] - Optional configuration.
 * @param {number} [options.readOffset] - Initial read offset to set on the buffer.
 * @returns {object} A forge.util.DataBuffer instance.
 */
function makeBufferFromBytes(bytes, options = {}) {
  // Create a fresh DataBuffer and fill it byte‑by‑byte.
  const buf = new node_forge.util.DataBuffer();
  for (const b of bytes) {
    // putByte expects a number in the range 0‑255.
    buf.putByte(b);
  }

  if (typeof options.readOffset === 'number') {
    buf.read = options.readOffset;
  }
  return buf;
}

describe('util.DataBuffer.prototype.getInt16Le', function () {
  // the buffer instance used in each test
  let buffer;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Create a fresh DataBuffer before each test
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // Explicitly clear the buffer (good practice, not strictly needed)
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
  });

  after(function () {
    // No global teardown required
  });

  it('should read a 16‑bit integer written in little‑endian order', function () {
    // Write the value 0x1234 (4660) in little‑endian format
    buffer.putInt16Le(0x1234);
    // Read it back
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0x1234);
    // After reading, the buffer should be empty
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should interpret the value as a signed 16‑bit integer', function () {
    // 0xFFFF is -1 when interpreted as a signed 16‑bit integer
    buffer.putInt16Le(0xFFFF);
    const val = buffer.getInt16Le();
    assert.strictEqual(val, -1);
  });

  it('should advance the read pointer after each read', function () {
    // Write two distinct values
    buffer.putInt16Le(0x0102); // bytes: 0x02 0x01
    buffer.putInt16Le(0x0304); // bytes: 0x04 0x03

    // First read
    const first = buffer.getInt16Le();
    assert.strictEqual(first, 0x0102);

    // Second read
    const second = buffer.getInt16Le();
    assert.strictEqual(second, 0x0304);

    // Buffer should now be empty
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should correctly handle the full range of unsigned values (0‑65535)', function () {
    // Test a few edge values
    const testValues = [0x0000, 0x7FFF, 0x8000, 0xFFFF];
    testValues.forEach((v) => {
      buffer.putInt16Le(v);
      const read = buffer.getInt16Le();
      // For values >= 0x8000 the signed interpretation will be negative,
      // so we compare using the same signed conversion that DataView performs.
      const expected = new DataView(
        new Uint8Array([v & 0xFF, (v >> 8) & 0xFF]).buffer
      ).getInt16(0, true);
      assert.strictEqual(read, expected);
    });
  });

  it('basic positive value – reads 0x1234 correctly', function () {
    // 0x34, 0x12 (little‑endian) → 0x1234 (4660)
    buffer = makeBufferFromBytes([0x34, 0x12]);
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0x1234);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('signed negative value – 0xFFFF interpreted as -1', function () {
    buffer = makeBufferFromBytes([0xFF, 0xFF]);
    const val = buffer.getInt16Le();
    assert.strictEqual(val, -1);
  });

  it('sequential reads – two values 1 and 2', function () {
    buffer = makeBufferFromBytes([0x01, 0x00, 0x02, 0x00]);
    const first = buffer.getInt16Le();
    const second = buffer.getInt16Le();
    assert.strictEqual(first, 1);
    assert.strictEqual(second, 2);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('insufficient bytes – empty buffer returns 0', function () {
    // buffer already empty from beforeEach
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0);
  });

  it('insufficient bytes – single byte returns that byte as signed value', function () {
    buffer = makeBufferFromBytes([0x7F]); // 127
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 127);
  });

  it('read offset with Uint8Array backing – starts at offset 1', function () {
    // Underlying bytes: AA BB CC DD, readOffset = 1 → BB CC
    buffer = makeBufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD], { readOffset: 1 });
    const val = buffer.getInt16Le(); // little‑endian: 0xCCBB (signed => -13125)
    assert.strictEqual(val, -13125);
    // read pointer should have advanced by 2 (1 → 3)
    assert.strictEqual(buffer.read, 3);
  });

  it('maximum positive value (0x7FFF) – returns 32767', function () {
    // Little‑endian bytes: 0xFF, 0x7F
    buffer = makeBufferFromBytes([0xFF, 0x7F]);
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 32767);
  });

  it('minimum negative value (0x8000) – returns -32768', function () {
    // Little‑endian bytes: 0x00, 0x80
    buffer = makeBufferFromBytes([0x00, 0x80]);
    const val = buffer.getInt16Le();
    assert.strictEqual(val, -32768);
  });

  it('second sequential read – after first read returns 1', function () {
    buffer = makeBufferFromBytes([0x01, 0x00, 0x02, 0x00]);
    const first = buffer.getInt16Le(); // 1
    assert.strictEqual(first, 1);
    const second = buffer.getInt16Le(); // 2
    assert.strictEqual(second, 2);
  });

  it('round‑trip using putInt16Le – reads back signed value', function () {
    // Write 0xABCD (bytes CD AB) then read back
    buffer.putInt16Le(0xABCD);
    const val = buffer.getInt16Le();
    // 0xABCD as signed 16‑bit = -21555
    assert.strictEqual(val, -21555);
  });

  it('insufficient bytes with readOffset near end – returns 0', function () {
    // Bytes: 01 02 03, readOffset = 2 → only one byte left
    buffer = makeBufferFromBytes([0x01, 0x02, 0x03], { readOffset: 2 });
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0);
  });

  it('mixed reads – getByte then getInt16Le', function () {
    buffer = makeBufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD]);
    const firstByte = buffer.getByte();
    // getByte returns a signed 8‑bit value
    assert.strictEqual(firstByte, -86);
    const val = buffer.getInt16Le(); // reads BB CC → 0xCCBB (signed => -13125)
    assert.strictEqual(val, -13125);
    // read pointer should now be 3 (1 byte + 2 bytes)
    assert.strictEqual(buffer.read, 3);
  });

  it('read pointer advancement verification – returns 0x2211', function () {
    buffer = makeBufferFromBytes([0x11, 0x22, 0x33, 0x44]);
    const val = buffer.getInt16Le(); // little‑endian 0x2211 = 8721 (signed positive)
    assert.strictEqual(val, 0x2211);
    assert.strictEqual(buffer.read, 2);
  });

  it('read offset equal to buffer length – returns 0', function () {
    buffer = makeBufferFromBytes([0x01, 0x02]);
    buffer.read = buffer.length(); // set to 2 (end of buffer)
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0);
  });

  it('read offset beyond buffer length – returns 0', function () {
    buffer = makeBufferFromBytes([0xAA, 0xBB, 0xCC]);
    buffer.read = 4; // beyond length (3)
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0);
  });

  it('negative read offset – returns 0', function () {
    buffer = makeBufferFromBytes([0x00, 0x01]);
    buffer.read = -1;
    const val = buffer.getInt16Le();
    assert.strictEqual(val, 0);
  });
});
