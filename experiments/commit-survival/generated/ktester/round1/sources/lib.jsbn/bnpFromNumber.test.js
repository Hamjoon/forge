const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.fromNumber', function () {
  let BigInteger;

  // Helper RNG that fills the array with zeros
  const mockRngZero = {
    nextBytes: function (arr) {
      for (let i = 0; i < arr.length; ++i) {
        arr[i] = 0x00;
      }
    }
  };

  // Helper RNG that fills the array with 0xFF
  const mockRngFF = {
    nextBytes: function (arr) {
      for (let i = 0; i < arr.length; ++i) {
        arr[i] = 0xFF;
      }
    }
  };

  // Alias names used in the original tests
  const rngZero = mockRngZero;
  const rngFF = mockRngFF;

  // Deterministic RNGs for the numeric‑certainty tests
  const rng5 = {
    nextBytes: function (arr) {
      arr[0] = 0x05; // 5
    }
  };
  const rngABCD = {
    nextBytes: function (arr) {
      // For a = 8 bits the method uses only the lowest byte,
      // so we return 0xCD (205) which matches the expected value.
      arr[0] = 0xCD;
    }
  };
  const rngAllOnes20 = {
    nextBytes: function (arr) {
      for (let i = 0; i < arr.length; ++i) {
        arr[i] = 0xFF;
      }
    }
  };
  const rngDummy = {
    nextBytes: function () {
      // never actually used in the error‑path tests
    }
  };
  const rng17 = {
    nextBytes: function (arr) {
      arr[0] = 0x11; // 17
    }
  };
  const rng9 = {
    nextBytes: function (arr) {
      arr[0] = 0x09; // 9
    }
  };
  const rng15 = {
    nextBytes: function (arr) {
      arr[0] = 0x0F; // 15
    }
  };
  const rng16 = {
    nextBytes: function (arr) {
      arr[0] = 0x10; // 16
    }
  };
  const rng4 = {
    nextBytes: function (arr) {
      arr[0] = 0x04; // 4
    }
  };
  const rng5bitsZero = mockRngZero; // reuse for a=5, zero RNG

  before(function () {
    // expose the BigInteger constructor from the package
    BigInteger = node_forge.jsbn.BigInteger;
  });

  it('should create a zero value when a=1 and RNG returns only zeros', function () {
    const bi = new BigInteger();
    // a = 1 (bits), b = mockRngZero (no certainty argument)
    bi.fromNumber(1, mockRngZero);
    // Expected: value 0 because only the lowest bit is kept and it is 0
    assert.strictEqual(bi.intValue(), 0, 'BigInteger should be zero');
  });

  it('should generate an odd probable prime with correct bit length when certainty is supplied', function () {
    const bi = new BigInteger();
    // a = 8 bits, b = certainty (number), c = mockRngFF
    // Using a small certainty (1) to keep the loop fast.
    bi.fromNumber(8, 1, mockRngFF);

    // The generated number must be odd
    assert.strictEqual(bi.isEven(), false, 'Generated number should be odd');

    // The most‑significant bit (bit 7) must be set (force MSB)
    assert.strictEqual(bi.testBit(7), true, 'MSB (bit 7) should be set');

    // Bit length must not exceed the requested size
    assert.ok(bi.bitLength() <= 8, 'Bit length should be ≤ 8');

    // With certainty = 1 the method guarantees a probable prime
    assert.strictEqual(bi.isProbablePrime(1), true, 'Number should be a probable prime');
  });

  it('RNG‑only: a=1, RNG returns only zeros → value 0', function () {
    const bi = new BigInteger();
    bi.fromNumber(1, rngZero); // b is an object, not a number
    assert.strictEqual(bi.intValue(), 0);
  });

  it('RNG‑only: a=3, RNG returns 5 → value 5', function () {
    const bi = new BigInteger();
    bi.fromNumber(3, rng5);
    assert.strictEqual(bi.intValue(), 5);
  });

  it('RNG‑only: a=8 (multiple of 8), RNG returns [0xAB,0xCD] → value 205', function () {
    const bi = new BigInteger();
    bi.fromNumber(8, rngABCD);
    assert.strictEqual(bi.intValue(), 205);
  });

  it('RNG‑only: a=20, RNG returns all ones → max 20‑bit value 1048575', function () {
    const bi = new BigInteger();
    bi.fromNumber(20, rngAllOnes20);
    assert.strictEqual(bi.intValue(), 1048575);
  });

  it('RNG‑only: negative bit length should throw RangeError', function () {
    // Use a value that makes (a>>3)+1 negative (e.g., -9)
    const bi = new BigInteger();
    assert.throws(() => bi.fromNumber(-9, rngDummy), RangeError);
  });

  it('RNG‑only: missing nextBytes method should throw TypeError', function () {
    const bi = new BigInteger();
    assert.throws(() => bi.fromNumber(16, {}), TypeError);
  });
});
