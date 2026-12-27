const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putSignedInt', function () {
  // Buffer instance that will be re‑created before each test
  let buf;

  beforeEach(function () {
    // Create a fresh ByteBuffer for every test case
    buf = new node_forge.util.ByteBuffer();
  });

  afterEach(function () {
    // Explicitly clear the buffer (not strictly necessary but keeps the
    // lifecycle clear)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  // Helper to convert a binary string returned by getBytes() into a hex string
  function toHex(binaryStr) {
    let hex = '';
    for (let i = 0; i < binaryStr.length; ++i) {
      const b = binaryStr.charCodeAt(i);
      hex += (b < 16 ? '0' : '') + b.toString(16);
    }
    return hex;
  }

  it('should correctly encode positive 8‑bit signed integer', function () {
    buf.putSignedInt(0x7f, 8); // 127
    assert.strictEqual(buf.toHex(), '7f');
  });

  it('should correctly encode negative 8‑bit signed integer', function () {
    buf.putSignedInt(-1, 8);
    assert.strictEqual(buf.toHex(), 'ff');

    buf.clear();
    buf.putSignedInt(-128, 8);
    assert.strictEqual(buf.toHex(), '80');
  });

  it('should correctly encode positive 16‑bit signed integer', function () {
    buf.putSignedInt(0x1234, 16);
    assert.strictEqual(buf.toHex(), '1234');
  });

  it('should correctly encode negative 16‑bit signed integer', function () {
    buf.putSignedInt(-1, 16);
    assert.strictEqual(buf.toHex(), 'ffff');

    buf.clear();
    buf.putSignedInt(-32768, 16);
    assert.strictEqual(buf.toHex(), '8000');
  });

  it('should correctly encode positive 24‑bit signed integer', function () {
    buf.putSignedInt(0x010203, 24);
    assert.strictEqual(buf.toHex(), '010203');
  });

  it('should correctly encode negative 24‑bit signed integer', function () {
    buf.putSignedInt(-1, 24);
    assert.strictEqual(buf.toHex(), 'ffffff');

    buf.clear();
    // -(2^23) = -8388608 => 0x800000 in two’s complement
    buf.putSignedInt(-8388608, 24);
    assert.strictEqual(buf.toHex(), '800000');
  });

  it('should correctly encode positive 32‑bit signed integer', function () {
    buf.putSignedInt(0x89abcdef, 32);
    assert.strictEqual(buf.toHex(), '89abcdef');
  });

  it('should correctly encode negative 32‑bit signed integer', function () {
    buf.putSignedInt(-1, 32);
    assert.strictEqual(buf.toHex(), 'ffffffff');

    buf.clear();
    // -(2^31) = -2147483648 => 0x80000000
    buf.putSignedInt(-2147483648, 32);
    assert.strictEqual(buf.toHex(), '80000000');
  });

  it('should throw an error for unsupported bit sizes', function () {
    assert.throws(() => {
      buf.putSignedInt(1, 12);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should produce the same binary output as getBytes()', function () {
    buf.putSignedInt(-12345, 16);
    const expectedHex = buf.toHex();          // capture before consuming
    const binary = buf.getBytes();            // binary‑encoded string
    const hexFromBinary = toHex(binary);      // convert to hex
    assert.strictEqual(hexFromBinary, expectedHex);
  });

  it('supports chaining and returns the same buffer instance', function () {
    const ret = buf.putSignedInt(1, 8).putSignedInt(-1, 8);
    assert.strictEqual(ret, buf, 'method should return the same buffer for chaining');
    assert.strictEqual(buf.toHex(), '01ff');
  });
});
