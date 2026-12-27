const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt16', function () {
  // The buffer instance used in each test
  let buf;

  // Runs once before the whole suite
  before(function () {
    // No global setup required
  });

  // Runs before each individual test
  beforeEach(function () {
    // `forge.util.createBuffer()` returns a ByteStringBuffer that implements
    // `putInt16`. The original `DataBuffer` constructor is not part of the
    // public API, so we use the supported factory method.
    buf = node_forge.util.createBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer (good practice, though a new one is created each time)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown required
  });

  // Helper to obtain a Uint8Array from the DataBuffer's binary string
  function getUint8Array(dataBuffer) {
    // DataBuffer#getBytes() returns a binary string; convert it to a Buffer (Uint8Array)
    return Buffer.from(dataBuffer.getBytes(), 'binary');
  }

  it('should write a positive 16‑bit integer in big‑endian order', function () {
    // 0x1234 -> bytes [0x12, 0x34]
    buf.putInt16(0x1234);
    const bytes = getUint8Array(buf);
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes[0], 0x12);
    assert.strictEqual(bytes[1], 0x34);
  });

  it('should write the maximum unsigned 16‑bit value (65535) as 0xFF 0xFF', function () {
    // 65535 == 0xFFFF (signed -1)
    buf.putInt16(0xFFFF);
    const bytes = getUint8Array(buf);
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes[0], 0xFF);
    assert.strictEqual(bytes[1], 0xFF);
  });

  it('should correctly handle negative numbers using two’s complement', function () {
    // -1 should be encoded as 0xFF 0xFF
    buf.putInt16(-1);
    const bytes = getUint8Array(buf);
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes[0], 0xFF);
    assert.strictEqual(bytes[1], 0xFF);
  });

  it('should return the buffer itself to allow chaining', function () {
    const ret = buf.putInt16(0xABCD);
    assert.strictEqual(ret, buf, 'putInt16 should return the same buffer instance');
    // Verify the bytes are still correct after chaining
    const bytes = getUint8Array(buf);
    assert.deepStrictEqual(Array.from(bytes), [0xAB, 0xCD]);
  });

  it('should coerce non‑numeric arguments to 0 and write two zero bytes', function () {
    // `putInt16` does not throw on non‑numeric input; it coerces via bitwise ops.
    buf.putInt16('not-a-number');
    const bytes = getUint8Array(buf);
    assert.strictEqual(bytes.length, 2);
    assert.deepStrictEqual(Array.from(bytes), [0x00, 0x00]);
  });
});
