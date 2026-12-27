const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt', function () {
  // No special global setup needed
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should put an 8‑bit integer', function () {
    const buf = new node_forge.util.ByteBuffer();
    const ret = buf.putInt(0xAB, 8);
    // method should be chainable
    assert.strictEqual(ret, buf);
    // one byte: 0xAB
    assert.strictEqual(buf.toHex(), 'ab');
  });

  it('should put a 16‑bit integer in big‑endian order', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt(0x1234, 16);
    assert.strictEqual(buf.toHex(), '1234');
  });

  it('should put a 24‑bit integer in big‑endian order', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt(0x112233, 24);
    assert.strictEqual(buf.toHex(), '112233');
  });

  it('should put a 32‑bit integer in big‑endian order', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt(0xDEADBEEF, 32);
    assert.strictEqual(buf.toHex(), 'deadbeef');
  });

  it('should concatenate multiple putInt calls correctly', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putInt(0x01, 8)
       .putInt(0x0203, 16)
       .putInt(0x040506, 24)
       .putInt(0x0708090A, 32);
    // Expected: 01 02 03 04 05 06 07 08 09 0a
    assert.strictEqual(buf.toHex(), '0102030405060708090a');
  });

  it('should throw an error for unsupported bit sizes', function () {
    const buf = new node_forge.util.ByteBuffer();
    assert.throws(() => {
      buf.putInt(0xFF, 7);
    }, /Only 8, 16, 24, or 32 bits supported/);
    assert.throws(() => {
      buf.putInt(0xFF, 0);
    }, /Only 8, 16, 24, or 32 bits supported/);
    assert.throws(() => {
      buf.putInt(0xFF, 64);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });
});
