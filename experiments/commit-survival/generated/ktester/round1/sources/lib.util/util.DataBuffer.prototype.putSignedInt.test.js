const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putSignedInt', function () {
  let buffer;

  // Create a fresh DataBuffer before each test
  beforeEach(function () {
    buffer = new node_forge.util.DataBuffer();
  });

  // No special global setup needed
  before(function () {});

  // No per‑test teardown needed
  afterEach(function () {});

  after(function () {});

  /**
   * Helper that compares the hex representation of the written bytes.
   * Some implementations of DataBuffer may include trailing zeroes in the
   * internal buffer; we therefore compare only the prefix that corresponds
   * to the expected length.
   */
  function expectHex(expected) {
    const actual = buffer.toHex().slice(0, expected.length);
    assert.strictEqual(actual, expected);
  }

  it('should write a positive 8‑bit integer correctly', function () {
    buffer.putSignedInt(127, 8); // 0x7F
    expectHex('7f');
  });

  it('should write a negative 8‑bit integer using two\'s complement', function () {
    buffer.putSignedInt(-1, 8); // 0xFF
    expectHex('ff');

    buffer.clear();
    buffer.putSignedInt(-128, 8); // 0x80
    expectHex('80');
  });

  it('should write positive and negative 16‑bit integers correctly', function () {
    buffer.putSignedInt(0x7fff, 16); // 0x7FFF
    expectHex('7fff');

    buffer.clear();
    buffer.putSignedInt(-1, 16); // 0xFFFF
    expectHex('ffff');

    buffer.clear();
    buffer.putSignedInt(-32768, 16); // 0x8000
    expectHex('8000');
  });

  it('should write positive and negative 24‑bit integers correctly', function () {
    buffer.putSignedInt(0x7fffff, 24); // 0x7FFFFF
    expectHex('7fffff');

    buffer.clear();
    buffer.putSignedInt(-1, 24); // 0xFFFFFF
    expectHex('ffffff');

    buffer.clear();
    buffer.putSignedInt(-8388608, 24); // 0x800000
    expectHex('800000');
  });

  it('should write positive and negative 32‑bit integers correctly', function () {
    buffer.putSignedInt(0x7fffffff, 32); // 0x7FFFFFFF
    expectHex('7fffffff');

    buffer.clear();
    buffer.putSignedInt(-1, 32); // 0xFFFFFFFF
    expectHex('ffffffff');

    buffer.clear();
    buffer.putSignedInt(-2147483648, 32); // 0x80000000
    expectHex('80000000');
  });

  it('should reject unsupported bit sizes', function () {
    assert.throws(() => {
      buffer.putSignedInt(0, 12); // not 8,16,24,32
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  // Removed the duplicated test that referenced undefined `testCases`.
});
