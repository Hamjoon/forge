const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn');
// No additional external dependencies are required.

function createMock(value) {
  if (value && typeof value === 'object' && value.mockRng) {
    // Currently we only need a zero‑byte RNG
    if (value.mockRng === 'zeroBytes') {
      return {
        nextBytes: function (arr) {
          for (let i = 0; i < arr.length; ++i) arr[i] = 0;
        }
      };
    }
    // Extend with other deterministic behaviours if required
    throw new Error(`Unsupported mockRng type: ${value.mockRng}`);
  }
  return value;
}

describe('BigInteger', function () {
  // Shared variables for the suite
  let a, b, c;

  // Runs once before the entire suite
  before(function () {
    // Ensure the module is loaded correctly
    assert.ok(jsbn);
    assert.ok(jsbn.BigInteger, 'BigInteger constructor should be exported');
  });

  // Runs before each test case
  beforeEach(function () {
    // Fresh instances for each test to avoid cross‑test contamination
    // Use string + radix constructors to avoid the RNG requirement of the numeric constructor
    a = new jsbn.BigInteger('12345', 10);          // from a number represented as a string
    b = new jsbn.BigInteger('ff', 16);            // from a hex string
    c = new jsbn.BigInteger();                    // empty (null) constructor
  });

  // Runs after each test case
  afterEach(function () {
    // Explicitly clear references (helpful for memory‑intensive tests)
    a = b = c = null;
  });

  // Runs once after the entire suite
  after(function () {
    // No global teardown needed for this simple suite
  });

  // ----- Basic construction tests -----
  it('should construct from a number correctly', function () {
    assert.strictEqual(a.toString(10), '12345');
  });

  it('should construct from a string with radix', function () {
    // "ff" in base 16 is 255 in decimal
    assert.strictEqual(b.toString(10), '255');
  });

  it('should handle an empty constructor without throwing', function () {
    // An empty BigInteger should represent 0
    assert.strictEqual(c.toString(10), '0');
  });

  // ----- Arithmetic tests -----
  it('should add two BigIntegers correctly', function () {
    const sum = a.add(b); // 12345 + 255 = 12600
    assert.strictEqual(sum.toString(10), '12600');
  });

  it('should subtract correctly', function () {
    const diff = a.subtract(b); // 12345 - 255 = 12090
    assert.strictEqual(diff.toString(10), '12090');
  });

  it('should multiply correctly', function () {
    const prod = a.multiply(b); // 12345 * 255 = 3147975
    assert.strictEqual(prod.toString(10), '3147975');
  });

  // ----- Comparison tests -----
  it('should compare correctly', function () {
    assert.strictEqual(a.compareTo(b) > 0, true); // 12345 > 255
    assert.strictEqual(b.compareTo(a) < 0, true);
    assert.strictEqual(a.compareTo(a), 0);
  });

  // ----- Bit‑length and bit‑operations tests -----
  it('should report correct bit length', function () {
    // 12345 in binary is 11000000111001 → 14 bits
    assert.strictEqual(a.bitLength(), 14);
  });

  it('should correctly perform left shift', function () {
    const shifted = a.shiftLeft(2); // multiply by 4
    assert.strictEqual(shifted.toString(10), (12345 * 4).toString());
  });

  it('should correctly perform right shift', function () {
    const shifted = a.shiftRight(1); // integer divide by 2
    assert.strictEqual(shifted.toString(10), Math.floor(12345 / 2).toString());
  });

  // ----- Modulo and exponentiation tests -----
  it('should compute modulus correctly', function () {
    const mod = a.mod(b); // 12345 % 255 = 60
    assert.strictEqual(mod.toString(10), '60');
  });

  it('should compute modular exponentiation (modPow) correctly', function () {
    // 2^10 mod 1000 = 24
    const base = new jsbn.BigInteger('2', 10);
    const exp = new jsbn.BigInteger('10', 10);
    const mod = new jsbn.BigInteger('1000', 10);
    const result = base.modPow(exp, mod);
    assert.strictEqual(result.toString(10), '24');
  });
});
