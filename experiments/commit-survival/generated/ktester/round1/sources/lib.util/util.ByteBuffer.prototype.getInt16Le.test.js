const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt16Le', function () {
  // The buffer instance used in each test
  let buf;

  // Runs once before the suite starts
  before(function () {
    // No global setup required
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh ByteBuffer for isolation
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer (not strictly necessary but keeps state clean)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  // Runs once after the suite finishes
  after(function () {
    // No teardown needed
  });

  it('should read a 16‑bit little‑endian integer correctly', function () {
    // 0x1234 stored little‑endian => bytes 0x34, 0x12
    const raw = String.fromCharCode(0x34, 0x12);
    buf.putBytes(raw);

    const val = buf.getInt16Le();
    assert.strictEqual(val, 0x1234, 'Value read should be 0x1234 (4660)');
  });

  it('should advance the read pointer by 2 bytes after reading', function () {
    const raw = String.fromCharCode(0xAA, 0x55); // 0x55AA little‑endian
    buf.putBytes(raw);

    const startRead = buf.read; // should be 0
    const val = buf.getInt16Le();
    const endRead = buf.read;

    assert.strictEqual(val, 0x55AA, 'Value read should be 0x55AA (21930)');
    assert.strictEqual(endRead - startRead, 2, 'Read pointer should advance by 2');
  });

  it('should allow sequential reads of multiple 16‑bit values', function () {
    // Sequence: 0x0102, 0x0304 (little‑endian)
    const raw = String.fromCharCode(
      0x02, 0x01, // first value 0x0102
      0x04, 0x03  // second value 0x0304
    );
    buf.putBytes(raw);

    const first = buf.getInt16Le();
    const second = buf.getInt16Le();

    assert.strictEqual(first, 0x0102, 'First value should be 0x0102 (258)');
    assert.strictEqual(second, 0x0304, 'Second value should be 0x0304 (772)');
    assert.strictEqual(buf.read, 4, 'Read pointer should be at the end of the buffer');
  });

  it('should return 0 when reading beyond the available bytes', function () {
    // Buffer contains only one byte
    buf.putByte(0xFF);

    const val = buf.getInt16Le(); // attempts to read two bytes
    // With missing second byte, charCodeAt returns NaN, bitwise ops coerce to 0
    assert.strictEqual(val, 0x00FF, 'Missing high byte should be treated as 0');
    assert.strictEqual(buf.read, 2, 'Read pointer should still advance by 2');
  });

    it('basic little‑endian read (0x01 low, 0x02 high) → 0x0201 (513)', function () {
        buf.putBytes(String.fromCharCode(0x01, 0x02));
        const val = buf.getInt16Le();
        assert.strictEqual(val, 0x0201);
        assert.strictEqual(buf.read, 2);
      });

    it('high‑order byte (0x34 low, 0x80 high) → 0x8034 (32820)', function () {
        buf.putBytes(String.fromCharCode(0x34, 0x80));
        const val = buf.getInt16Le();
        assert.strictEqual(val, 0x8034);
        assert.strictEqual(buf.read, 2);
      });

    it('insufficient data (single byte 0x01) → 0x0001 (1)', function () {
        buf.putByte(0x01);
        const val = buf.getInt16Le();
        // charCodeAt(1) is NaN → treated as 0
        assert.strictEqual(val, 0x01);
        assert.strictEqual(buf.read, 2);
      });

    it('empty buffer → 0', function () {
        const val = buf.getInt16Le();
        assert.strictEqual(val, 0);
        assert.strictEqual(buf.read, 2);
      });

    it('maximum 16‑bit value (0xFF,0xFF) → 0xFFFF (65535)', function () {
        buf.putBytes(String.fromCharCode(0xFF, 0xFF));
        const val = buf.getInt16Le();
        assert.strictEqual(val, 0xFFFF);
        assert.strictEqual(buf.read, 2);
      });

    it('zero value (0x00,0x00) → 0', function () {
        buf.putBytes(String.fromCharCode(0x00, 0x00));
        const val = buf.getInt16Le();
        assert.strictEqual(val, 0);
        assert.strictEqual(buf.read, 2);
      });

    it('sequential reads (0x01,0x02,0x03,0x04)', function () {
        buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03, 0x04));
        const first = buf.getInt16Le(); // 0x0201
        const second = buf.getInt16Le(); // 0x0403
        assert.strictEqual(first, 0x0201);
        assert.strictEqual(second, 0x0403);
        assert.strictEqual(buf.read, 4);
      });

    it('non‑zero read offset (skip first two bytes)', function () {
        buf.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC, 0xDD));
        buf.read = 2; // manually advance
        const val = buf.getInt16Le(); // reads 0xCC (low), 0xDD (high)
        assert.strictEqual(val, 0xDDCC);
        assert.strictEqual(buf.read, 4);
      });

    it('high Unicode code unit (>255) handling', function () {
        // 0x1234 (4660) and 0x56 (86)
        const raw = String.fromCharCode(0x1234) + String.fromCharCode(0x56);
        buf.putBytes(raw);
        const val = buf.getInt16Le();
        // 0x1234 ^ (0x56 << 8) = 0x4434 = 17460
        assert.strictEqual(val, 0x4434);
        assert.strictEqual(buf.read, 2);
      });

    it('leftover data after read (0x01,0x02,0xFF)', function () {
        buf.putBytes(String.fromCharCode(0x01, 0x02, 0xFF));
        const first = buf.getInt16Le(); // 0x0201
        const leftover = buf.getByte(); // should be 0xFF
        assert.strictEqual(first, 0x0201);
        assert.strictEqual(leftover, 0xFF);
        assert.strictEqual(buf.read, 3);
      });

    it('calling getInt16Le with non‑object this throws TypeError', function () {
        assert.throws(
          () => {
            // eslint-disable-next-line no-invalid-this
            node_forge.util.ByteStringBuffer.prototype.getInt16Le.call(null);
          },
          TypeError
        );
      });

    it('missing data property throws TypeError', function () {
        const temp = new node_forge.util.ByteBuffer();
        delete temp.data;
        assert.throws(() => temp.getInt16Le(), TypeError);
      });

    it('data not a string throws TypeError', function () {
        const temp = new node_forge.util.ByteBuffer();
        temp.data = 12345; // replace with a number
        assert.throws(() => temp.getInt16Le(), TypeError);
      });
});
