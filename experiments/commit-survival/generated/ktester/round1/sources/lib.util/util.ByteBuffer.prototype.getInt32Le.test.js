const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt32Le', function () {
  let buf;

  // Helper to build a binary string from an array of byte values
  function bytesToBinary(arr) {
    return arr.map(b => String.fromCharCode(b)).join('');
  }

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Create a fresh buffer for each test
    // The buffer will be (re)populated inside each test case
    buf = null;
  });

  afterEach(function () {
    // Cleanup reference
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should read a 32‑bit little‑endian integer correctly', function () {
    // bytes: 0x01 0x02 0x03 0x04  (little‑endian => 0x04030201)
    const data = bytesToBinary([0x01, 0x02, 0x03, 0x04]);
    buf = new node_forge.util.ByteBuffer(data);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0x04030201);
  });

  it('should advance the read pointer after each call', function () {
    // 8 bytes: first int = 0x01 0x02 0x03 0x04  => 0x04030201
    // second int = 0xFF 0xEE 0xDD 0xCC => 0xCCDDEEFF (signed: -857870593)
    const data = bytesToBinary([
      0x01, 0x02, 0x03, 0x04,
      0xFF, 0xEE, 0xDD, 0xCC
    ]);
    buf = new node_forge.util.ByteBuffer(data);
    const first = buf.getInt32Le();
    const second = buf.getInt32Le();
    assert.strictEqual(first, 0x04030201);
    // node-forge returns a signed 32‑bit integer, so we compare against the signed value
    assert.strictEqual(second, -857870593);
  });

  it('should return 0 when reading past the end of the buffer', function () {
    // Buffer with exactly 4 bytes, then an extra read
    const data = bytesToBinary([0xAA, 0xBB, 0xCC, 0xDD]);
    buf = new node_forge.util.ByteBuffer(data);
    const ok = buf.getInt32Le(); // consumes the 4 bytes
    const beyond = buf.getInt32Le(); // nothing left
    // 0xDDCCBBAA as a signed 32‑bit integer is -573785174
    assert.strictEqual(ok, -573785174);
    // node-forge returns 0 when there are not enough bytes left
    assert.strictEqual(beyond, 0, 'Expected 0 when reading past buffer end');
  });

  it('util.ByteStringBuffer.getInt32Le – basic read', function () {
    // Buffer: 0x01 0x02 0x03 0x04  (little‑endian => 0x04030201)
    const data = bytesToBinary([0x01, 0x02, 0x03, 0x04]);
    const buf = new node_forge.util.ByteBuffer(data);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0x04030201, 'Incorrect little‑endian value');
  });

  it('util.ByteStringBuffer.getInt32Le – round‑trip', function () {
    // Write 0x12345678 little‑endian, then read it back
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt32Le(0x12345678);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0x12345678, 'Round‑trip value mismatch');
  });

  it('util.ByteStringBuffer.getInt32Le – multiple sequential reads', function () {
    // 8 bytes: 0x01‑0x04 then 0x05‑0x08
    const data = bytesToBinary([
      0x01, 0x02, 0x03, 0x04,
      0x05, 0x06, 0x07, 0x08
    ]);
    const buf = new node_forge.util.ByteBuffer(data);
    const first = buf.getInt32Le();   // 0x04030201
    const second = buf.getInt32Le();  // 0x08070605
    assert.strictEqual(first, 0x04030201, 'First integer incorrect');
    assert.strictEqual(second, 0x08070605, 'Second integer incorrect');
  });

  it('util.ByteStringBuffer.getInt32Le – sign‑extension (0xFF bytes)', function () {
    // Four 0xFF bytes should be interpreted as -1 (0xFFFFFFFF)
    const data = bytesToBinary([0xFF, 0xFF, 0xFF, 0xFF]);
    const buf = new node_forge.util.ByteBuffer(data);
    const val = buf.getInt32Le();
    assert.strictEqual(val, -1, 'All‑FF pattern should yield -1');
  });

  it('util.ByteStringBuffer.getInt32Le – mixed high‑bit value', function () {
    // Bytes: 0x00,0x00,0x01,0x00 => 0x00010000 = 65536
    const data = bytesToBinary([0x00, 0x00, 0x01, 0x00]);
    const buf = new node_forge.util.ByteBuffer(data);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 65536, 'Incorrect handling of high byte');
  });

  it('util.ByteStringBuffer.getInt32Le – insufficient bytes (buffer too short)', function () {
    // Only two bytes: 0xAA, 0xBB
    const data = bytesToBinary([0xAA, 0xBB]);
    const buf = new node_forge.util.ByteBuffer(data);
    const val = buf.getInt32Le();
    // node-forge treats missing high‑order bytes as zero, yielding 0x0000BBAA (48042)
    assert.strictEqual(val, 48042, 'Short buffer should yield 0x0000BBAA (48042)');
  });

  it('util.ByteStringBuffer.getInt32Le – zero bytes', function () {
    // Four 0x00 bytes => 0
    const data = bytesToBinary([0x00, 0x00, 0x00, 0x00]);
    const buf = new node_forge.util.ByteBuffer(data);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0, 'All‑zero buffer should yield 0');
  });

  it('util.ByteStringBuffer.getInt32Le – exception when internal data is null', function () {
    const buf = new node_forge.util.ByteBuffer();
    // Corrupt the internal data deliberately
    buf.data = null;
    assert.throws(() => {
      buf.getInt32Le();
    }, TypeError, 'Expected TypeError when data is null');
  });
});
