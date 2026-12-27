const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt24Le', function () {
  // No global setup needed
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should write a 24‑bit integer in little‑endian order', function () {
    const buf = new node_forge.util.ByteBuffer();
    // 0x112233 => bytes 0x33 0x22 0x11
    buf.putInt24Le(0x112233);
    const bytes = buf.getBytes(); // binary string
    assert.strictEqual(bytes.length, 3);
    assert.strictEqual(bytes.charCodeAt(0), 0x33);
    assert.strictEqual(bytes.charCodeAt(1), 0x22);
    assert.strictEqual(bytes.charCodeAt(2), 0x11);
  });

  it('should handle zero correctly', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt24Le(0);
    const bytes = buf.getBytes();
    assert.strictEqual(bytes.length, 3);
    assert.strictEqual(bytes.charCodeAt(0), 0x00);
    assert.strictEqual(bytes.charCodeAt(1), 0x00);
    assert.strictEqual(bytes.charCodeAt(2), 0x00);
  });

  it('should handle the maximum 24‑bit value (0xFFFFFF)', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt24Le(0xFFFFFF);
    const bytes = buf.getBytes();
    assert.strictEqual(bytes.length, 3);
    assert.strictEqual(bytes.charCodeAt(0), 0xFF);
    assert.strictEqual(bytes.charCodeAt(1), 0xFF);
    assert.strictEqual(bytes.charCodeAt(2), 0xFF);
  });

  it('should ignore bits above 24 and write only the lower 24 bits', function () {
    const buf = new node_forge.util.ByteBuffer();
    // 0x12345678 -> lower 24 bits = 0x345678
    buf.putInt24Le(0x12345678);
    const bytes = buf.getBytes();
    assert.strictEqual(bytes.length, 3);
    assert.strictEqual(bytes.charCodeAt(0), 0x78);
    assert.strictEqual(bytes.charCodeAt(1), 0x56);
    assert.strictEqual(bytes.charCodeAt(2), 0x34);
  });

  it('should be chainable (return the buffer itself)', function () {
    const buf = new node_forge.util.ByteBuffer();
    const ret = buf.putInt24Le(0x010203);
    assert.strictEqual(ret, buf, 'putInt24Le should return the buffer for chaining');
  });
});
