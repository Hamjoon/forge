const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt24', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer
  beforeEach(function () {
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – discard the buffer
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should write a 24‑bit integer in big‑endian order', function () {
    // 0x010203 => bytes 0x01, 0x02, 0x03
    buf.putInt24(0x010203);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 3);
    assert.strictEqual(out.charCodeAt(0), 0x01);
    assert.strictEqual(out.charCodeAt(1), 0x02);
    assert.strictEqual(out.charCodeAt(2), 0x03);
  });

  it('should correctly handle the maximum 24‑bit value (0xFFFFFF)', function () {
    buf.putInt24(0xFFFFFF);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 3);
    assert.strictEqual(out.charCodeAt(0), 0xFF);
    assert.strictEqual(out.charCodeAt(1), 0xFF);
    assert.strictEqual(out.charCodeAt(2), 0xFF);
  });

  it('should correctly handle zero', function () {
    buf.putInt24(0);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 3);
    assert.strictEqual(out.charCodeAt(0), 0x00);
    assert.strictEqual(out.charCodeAt(1), 0x00);
    assert.strictEqual(out.charCodeAt(2), 0x00);
  });

  it('should correctly encode a negative number using two’s complement', function () {
    // -1 => 0xFFFFFFFF, the lower 24 bits are 0xFF,0xFF,0xFF
    buf.putInt24(-1);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 3);
    assert.strictEqual(out.charCodeAt(0), 0xFF);
    assert.strictEqual(out.charCodeAt(1), 0xFF);
    assert.strictEqual(out.charCodeAt(2), 0xFF);
  });

  it('should be chainable (return the buffer itself)', function () {
    const ret = buf.putInt24(0x112233);
    assert.strictEqual(ret, buf);
  });

    it('should truncate values larger than 24 bits to the lower 24 bits', function () {
        // 0x1234567 => lower 24 bits = 0x234567
        buf.putInt24(0x1234567);
        const out = buf.getBytes();
        assert.strictEqual(out.length, 3);
        assert.strictEqual(out.charCodeAt(0), 0x23);
        assert.strictEqual(out.charCodeAt(1), 0x45);
        assert.strictEqual(out.charCodeAt(2), 0x67);
      });
});
