const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putSignedInt', function () {
  // -------------------------------------------------------------------------
  //  Setup / teardown
  // -------------------------------------------------------------------------
  before(function () {
    // No global setup required for the node-forge package.
  });

  beforeEach(function () {
    // Create a fresh DataBuffer for each test case.
    this.buf = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // Explicitly drop the reference – helps the GC in long test runs.
    this.buf = null;
  });

  after(function () {
    // No global teardown needed.
  });

  // -------------------------------------------------------------------------
  //  Positive values
  // -------------------------------------------------------------------------
  it('should write a positive 8‑bit integer', function () {
    this.buf.putSignedInt(127, 8);
    // DataBuffer may contain trailing zeroes; compare only the written bytes.
    assert.strictEqual(this.buf.toHex().substring(0, 2), '7f');
  });

  it('should write a positive 16‑bit integer', function () {
    this.buf.putSignedInt(0x1234, 16);
    assert.strictEqual(this.buf.toHex().substring(0, 4), '1234');
  });

  it('should write a positive 24‑bit integer', function () {
    this.buf.putSignedInt(0x010203, 24);
    assert.strictEqual(this.buf.toHex().substring(0, 6), '010203');
  });

  it('should write a positive 32‑bit integer', function () {
    this.buf.putSignedInt(0xdeadbeef, 32);
    assert.strictEqual(this.buf.toHex().substring(0, 8), 'deadbeef');
  });

  // -------------------------------------------------------------------------
  //  Negative values (two’s complement)
  // -------------------------------------------------------------------------
  it('should write -1 as an 8‑bit signed integer', function () {
    this.buf.putSignedInt(-1, 8);
    assert.strictEqual(this.buf.toHex().substring(0, 2), 'ff');
  });

  it('should write -128 as an 8‑bit signed integer', function () {
    this.buf.putSignedInt(-128, 8);
    assert.strictEqual(this.buf.toHex().substring(0, 2), '80');
  });

  it('should write -1 as a 16‑bit signed integer', function () {
    this.buf.putSignedInt(-1, 16);
    assert.strictEqual(this.buf.toHex().substring(0, 4), 'ffff');
  });

  it('should write -32768 as a 16‑bit signed integer', function () {
    this.buf.putSignedInt(-32768, 16);
    assert.strictEqual(this.buf.toHex().substring(0, 4), '8000');
  });

  it('should write -1 as a 24‑bit signed integer', function () {
    this.buf.putSignedInt(-1, 24);
    assert.strictEqual(this.buf.toHex().substring(0, 6), 'ffffff');
  });

  it('should write -1 as a 32‑bit signed integer', function () {
    this.buf.putSignedInt(-1, 32);
    assert.strictEqual(this.buf.toHex().substring(0, 8), 'ffffffff');
  });

  it('should write -2147483648 as a 32‑bit signed integer', function () {
    this.buf.putSignedInt(-2147483648, 32);
    assert.strictEqual(this.buf.toHex().substring(0, 8), '80000000');
  });

  // -------------------------------------------------------------------------
  //  Invalid bit‑size handling
  // -------------------------------------------------------------------------
  it('should throw an error for unsupported bit sizes', function () {
    assert.throws(() => {
      this.buf.putSignedInt(0, 12); // 12 is not allowed (only 8,16,24,32)
    }, /Only 8, 16, 24, or 32 bits supported/);
  });
});
