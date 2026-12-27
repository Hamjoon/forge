const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.flipBit', function () {
  // The BigInteger instance used in each test
  let baseBigInt;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Initialise a fresh BigInteger (value 10) before each test.
    // Use the string constructor with radix 10 to avoid the RNG‑dependent
    // overload that expects a random number generator.
    baseBigInt = new node_forge.jsbn.BigInteger('10', 10);
  });

  afterEach(function () {
    // Clean up reference – not strictly needed but keeps the pattern clear
    baseBigInt = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should flip the least‑significant bit (bit 0)', function () {
    const flipped = baseBigInt.flipBit(0); // 10 (1010) -> 11 (1011)

    // Verify the returned value is correct
    assert.strictEqual(flipped.toString(10), '11');

    // Ensure the original object is unchanged (flipBit is non‑mutating)
    assert.strictEqual(baseBigInt.toString(10), '10');
  });

  it('should flip an interior bit (bit 1) from 1 to 0', function () {
    const flipped = baseBigInt.flipBit(1); // 10 (1010) -> 8 (1000)

    assert.strictEqual(flipped.toString(10), '8');
    assert.strictEqual(baseBigInt.toString(10), '10');
  });

  it('should flip a higher bit that is currently 0 (bit 5)', function () {
    const flipped = baseBigInt.flipBit(5); // adds 2^5 = 32 => 10+32 = 42

    assert.strictEqual(flipped.toString(10), '42');
    assert.strictEqual(baseBigInt.toString(10), '10');
  });

  it('flipping the same bit twice restores the original value', function () {
    const once = baseBigInt.flipBit(3); // bit 3 is set in 10; toggling clears it -> 2
    const twice = once.flipBit(3); // toggle again -> back to 10

    assert.strictEqual(once.toString(10), '2');
    assert.strictEqual(twice.toString(10), '10');
    // Original must still be 10
    assert.strictEqual(baseBigInt.toString(10), '10');
  });

  it('should return a new BigInteger instance (not the same reference)', function () {
    const flipped = baseBigInt.flipBit(0);
    assert.notStrictEqual(flipped, baseBigInt);
  });

  it('throws TypeError when called on null', function () {
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.flipBit.call(null, 0);
    }, TypeError);
  });

  it('throws TypeError when bit index is a Symbol', function () {
    const bi = new node_forge.jsbn.BigInteger('1', 10);
    assert.throws(() => {
      bi.flipBit(Symbol('bit'));
    }, TypeError);
  });

  it('throws TypeError when called with undefined as this', function () {
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.flipBit.call(undefined, 5);
    }, TypeError);
  });
});
