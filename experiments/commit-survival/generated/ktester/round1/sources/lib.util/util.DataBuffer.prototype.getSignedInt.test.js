const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getSignedInt', function () {
  // The buffer instance used in each test
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global initialization needed
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh DataBuffer for isolation
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer (not strictly required but keeps the pattern)
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global cleanup needed
  });

  /**
   * Helper that writes a signed integer using putSignedInt,
   * resets the read pointer, then reads it back with getSignedInt.
   */
  function roundTrip(value, bits) {
    buffer.putSignedInt(value, bits);
    // Reset read pointer to the start of the buffer
    buffer.read = 0;
    return buffer.getSignedInt(bits);
  }

  // 8‑bit signed integers
  describe('8‑bit signed integers', function () {
    const cases = [
      { val: 0, bits: 8 },
      { val: 127, bits: 8 },
      { val: -128, bits: 8 },
      { val: -1, bits: 8 }
    ];

    cases.forEach(({ val, bits }) => {
      it(`should correctly round‑trip ${val}`, function () {
        const result = roundTrip(val, bits);
        assert.strictEqual(result, val);
      });
    });
  });

  // 16‑bit signed integers
  describe('16‑bit signed integers', function () {
    const cases = [
      { val: 0, bits: 16 },
      { val: 32767, bits: 16 },
      { val: -32768, bits: 16 },
      { val: -1, bits: 16 }
    ];

    cases.forEach(({ val, bits }) => {
      it(`should correctly round‑trip ${val}`, function () {
        const result = roundTrip(val, bits);
        assert.strictEqual(result, val);
      });
    });
  });

  // 24‑bit signed integers
  describe('24‑bit signed integers', function () {
    const cases = [
      { val: 0, bits: 24 },
      { val: 8388607, bits: 24 },      // 2^23‑1
      { val: -8388608, bits: 24 },     // -2^23
      { val: -1, bits: 24 }
    ];

    cases.forEach(({ val, bits }) => {
      it(`should correctly round‑trip ${val}`, function () {
        const result = roundTrip(val, bits);
        assert.strictEqual(result, val);
      });
    });
  });

  // 32‑bit signed integers
  describe('32‑bit signed integers', function () {
    const cases = [
      { val: 0, bits: 32 },
      { val: 2147483647, bits: 32 },   // 2^31‑1
      { val: -2147483648, bits: 32 },  // -2^31
      { val: -1, bits: 32 }
    ];

    cases.forEach(({ val, bits }) => {
      it(`should correctly round‑trip ${val}`, function () {
        const result = roundTrip(val, bits);
        assert.strictEqual(result, val);
      });
    });
  });

  // Invalid bit size should throw
  describe('invalid bit sizes', function () {
    it('should throw an error for unsupported bit length', function () {
      // Write a single byte so getSignedInt has something to read
      buffer.putByte(0x00);
      buffer.read = 0;
      assert.throws(() => {
        buffer.getSignedInt(12); // 12 is not allowed
      }, /Only 8, 16, 24, or 32 bits supported/);
    });
  });
});
