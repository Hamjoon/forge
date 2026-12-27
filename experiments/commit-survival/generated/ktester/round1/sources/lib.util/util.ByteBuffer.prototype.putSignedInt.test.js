const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putSignedInt', function () {
  let buf;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Create a fresh ByteBuffer for each test
    buf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // Clear reference
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  it('writes a positive 8‑bit signed integer correctly', function () {
    buf.putSignedInt(127, 8);
    assert.strictEqual(buf.toHex(), '7f');
  });

  it('writes a negative 8‑bit signed integer correctly (two\'s complement)', function () {
    buf.putSignedInt(-1, 8);
    assert.strictEqual(buf.toHex(), 'ff');
  });

  it('writes the most negative 8‑bit signed integer correctly', function () {
    buf.putSignedInt(-128, 8);
    assert.strictEqual(buf.toHex(), '80');
  });

  it('writes a negative 16‑bit signed integer correctly (two\'s complement)', function () {
    buf.putSignedInt(-1, 16);
    assert.strictEqual(buf.toHex(), 'ffff');
  });

  it('writes the most negative 16‑bit signed integer correctly', function () {
    buf.putSignedInt(-32768, 16);
    assert.strictEqual(buf.toHex(), '8000');
  });

  it('writes multiple signed integers sequentially', function () {
    buf.putSignedInt(-1, 8);   // 0xff
    buf.putSignedInt(2, 8);    // 0x02
    buf.putSignedInt(-300, 16); // 0xfe d4 (two\'s complement)
    assert.strictEqual(buf.toHex(), 'ff02fed4');
  });

  it('behaves the same as putInt for non‑negative values', function () {
    const pos = 0x123456;
    const bits = 24;
    const buf1 = node_forge.util.createBuffer();
    const buf2 = node_forge.util.createBuffer();
    buf1.putSignedInt(pos, bits);
    buf2.putInt(pos, bits);
    assert.strictEqual(buf1.toHex(), buf2.toHex());
  });

  it('throws an error for unsupported bit sizes', function () {
    assert.throws(() => {
      buf.putSignedInt(1, 7);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });
});
