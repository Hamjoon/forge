const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.rShiftTo', function () {
  // No global state to initialise, but the hooks are kept for future extensions
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should leave the number unchanged when shifting by 0 bits', function () {
    const src = new BigInteger('123456789', 10);
    const dst = new BigInteger(); // destination object
    src.rShiftTo(0, dst); // shift by 0 bits
    assert.strictEqual(dst.toString(10), src.toString(10), 'Result should be identical to source');
  });

  it('should correctly shift right by a number of bits smaller than DB', function () {
    // 0xff = 255 decimal, shifting right by 5 bits => floor(255 / 32) = 7
    // Construct from string to avoid the `fromNumber` path that requires a random source.
    const src = new BigInteger('255', 10);
    const dst = new BigInteger();
    src.rShiftTo(5, dst);
    assert.strictEqual(dst.toString(10), '7', '255 >> 5 should equal 7');
  });

  it('should correctly shift right by exactly DB bits (one whole digit)', function () {
    // 0x40000005 = 2^30 + 5. DB = 28, so shifting right by 28 bits yields 0x4.
    const src = new BigInteger('40000005', 16);
    const dst = new BigInteger();
    src.rShiftTo(28, dst);
    assert.strictEqual(dst.toString(16), '4', '0x40000005 >> 28 should equal 0x4');
  });

  it('should correctly shift right by more bits than the number occupies (result zero)', function () {
    // Use string construction to avoid the `fromNumber` path.
    const src = new BigInteger('1', 10);
    const dst = new BigInteger();
    src.rShiftTo(40, dst); // 40 > number of bits in src
    assert.strictEqual(dst.toString(10), '0', 'Shifting beyond length should yield zero');
  });

  it('should not modify the original BigInteger instance', function () {
    const src = new BigInteger('abcdef', 16);
    const original = src.toString(16);
    const dst = new BigInteger();
    src.rShiftTo(12, dst);
    assert.strictEqual(src.toString(16), original, 'Original object must stay unchanged');
  });
});
