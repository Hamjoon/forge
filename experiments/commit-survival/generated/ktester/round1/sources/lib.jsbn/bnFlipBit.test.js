const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.flipBit', function () {
  // No global state to initialise, but keep hooks for future extensions
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  /**
   * Helper to create a BigInteger from a decimal string.
   * The jsbn constructor signature is (value, radix).
   */
  function bigIntFromDec(decStr) {
    return new node_forge.jsbn.BigInteger(decStr, 10);
  }

  it('should flip the least‑significant bit from 0 to 1', function () {
    const bi = bigIntFromDec('0'); // 0b0
    const result = bi.flipBit(0);   // toggle bit 0 => 0b1
    assert.strictEqual(result.toString(10), '1');
  });

  it('should flip the least‑significant bit from 1 to 0', function () {
    const bi = bigIntFromDec('1'); // 0b1
    const result = bi.flipBit(0);   // toggle bit 0 => 0b0
    assert.strictEqual(result.toString(10), '0');
  });

  it('should flip a middle bit correctly', function () {
    const bi = bigIntFromDec('2'); // 0b10
    const result = bi.flipBit(0);   // toggle bit 0 => 0b11 (3)
    assert.strictEqual(result.toString(10), '3');
  });

  it('flipping the same bit twice restores the original value', function () {
    const original = bigIntFromDec('12345');
    const flippedOnce = original.flipBit(7);
    const flippedTwice = flippedOnce.flipBit(7);
    assert.strictEqual(flippedTwice.toString(10), original.toString(10));
  });

  it('should correctly add a high‑order bit beyond current length', function () {
    const bi = bigIntFromDec('1'); // 0b1
    const result = bi.flipBit(5);   // toggle bit 5 => adds 2^5 = 32 => 33
    assert.strictEqual(result.toString(10), '33');
  });

  it('should handle flipping bits on a negative number', function () {
    // -5 in two’s complement (for the internal representation) is represented by jsbn
    const bi = new node_forge.jsbn.BigInteger('-5', 10);
    const result = bi.flipBit(0); // toggle LSB
    // -5 = ...11111011, flipping LSB gives ...11111010 which is -6
    assert.strictEqual(result.toString(10), '-6');
  });

    it('bnFlipBit – basic same‑digit flip (5 ^ 1 = 4)', function () {
        // Flip the least‑significant bit of a small positive integer (5 = 0b101).
        const bi = new node_forge.jsbn.BigInteger('5', 10);
        const result = bi.flipBit(0);
        assert.strictEqual(result.toString(10), '4');
      });

    it('bnFlipBit – mask longer than operand (1 ^ 2^30)', function () {
        // The mask occupies two internal digits while the operand occupies one.
        const bi = new node_forge.jsbn.BigInteger('1', 10);
        const result = bi.flipBit(30);
        assert.strictEqual(result.toString(10), '1073741825');
      });

    it('bnFlipBit – mask shorter than operand (2^28+5 ^ 1)', function () {
        // Operand needs two digits; mask for bit 0 is a single‑digit number.
        const value = (1 << 28) + 5; // 2^28 + 5
        const bi = new node_forge.jsbn.BigInteger(value.toString(), 10);
        const result = bi.flipBit(0);
        assert.strictEqual(result.toString(10), '268435460'); // 2^28 + 4
      });

    it('bnFlipBit – negative number flip low bit (-1 ^ 1 = -2)', function () {
        const bi = new node_forge.jsbn.BigInteger('-1', 10);
        const result = bi.flipBit(0);
        assert.strictEqual(result.toString(10), '-2');
      });

    it('bnFlipBit – negative number flip high bit (-1 ^ 2^30)', function () {
        const bi = new node_forge.jsbn.BigInteger('-1', 10);
        const result = bi.flipBit(30);
        assert.strictEqual(result.toString(10), '-1073741825');
      });

    it('bnFlipBit – negative bit index (no‑op, value unchanged)', function () {
        const bi = new node_forge.jsbn.BigInteger('5', 10);
        const result = bi.flipBit(-1);
        assert.strictEqual(result.toString(10), '5');
      });

    it('bnFlipBit – this is null (should throw TypeError)', function () {
        assert.throws(() => {
          // Explicitly invoke the prototype method with a null `this`
          node_forge.jsbn.BigInteger.prototype.flipBit.call(null, 0);
        }, TypeError);
      });

    it('bnFlipBit – this is not a BigInteger (should throw TypeError)', function () {
        assert.throws(() => {
          node_forge.jsbn.BigInteger.prototype.flipBit.call({}, 0);
        }, TypeError);
      });

    it('bnFlipBit – bit index is NaN (should throw TypeError)', function () {
        const bi = new node_forge.jsbn.BigInteger('5', 10);
        assert.throws(() => {
          bi.flipBit(NaN);
        }, TypeError);
      });
});
