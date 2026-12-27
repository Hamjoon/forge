const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.changeBit', function () {
  // Instance that will be used in each test
  let bi;

  // Runs once before the whole suite
  before(function () {
    // No global setup required for this library
  });

  // Runs before each individual test
  beforeEach(function () {
    // Start each test with a fresh BigInteger representing zero
    bi = new node_forge.jsbn.BigInteger(0);
  });

  // Runs after each individual test
  afterEach(function () {
    // Clear reference – helps garbage collection in long suites
    bi = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No teardown needed
  });

  it('should set a bit using a custom OR operation', function () {
    // Set the 3rd bit (value 8)
    const mask = bi.changeBit(3, (x, y) => x | y);
    const expectedMask = new node_forge.jsbn.BigInteger(8);
    const expectedValue = new node_forge.jsbn.BigInteger(8);

    // The returned mask must equal the expected mask
    assert.strictEqual(mask.compareTo(expectedMask), 0);
    // The original object must now be mutated to the new value
    assert.strictEqual(bi.compareTo(expectedValue), 0);
  });

  it('should clear a bit using a custom AND‑NOT operation', function () {
    // Start with binary 1010 (decimal 10)
    bi = new node_forge.jsbn.BigInteger(10);
    // Clear the 1st bit (value 2)
    const mask = bi.changeBit(1, (x, y) => x & ~y);
    const expectedMask = new node_forge.jsbn.BigInteger(2);
    const expectedValue = new node_forge.jsbn.BigInteger(8); // 1000

    // Returned mask must be the cleared bit (2)
    assert.strictEqual(mask.compareTo(expectedMask), 0);
    // Original must now be 8
    assert.strictEqual(bi.compareTo(expectedValue), 0);
  });

  it('should flip a bit using a custom XOR operation', function () {
    // Start with binary 1010 (decimal 10)
    bi = new node_forge.jsbn.BigInteger(10);
    // Flip the 2nd bit (value 4)
    const mask = bi.changeBit(2, (x, y) => x ^ y);
    const expectedMask = new node_forge.jsbn.BigInteger(4);
    const expectedValue = new node_forge.jsbn.BigInteger(14); // 1110

    // Returned mask must be the flipped bit (4)
    assert.strictEqual(mask.compareTo(expectedMask), 0);
    // Original must now be 14
    assert.strictEqual(bi.compareTo(expectedValue), 0);
  });

  it('should work with high‑order bits beyond the first word', function () {
    // Use a number that requires more than one internal digit
    // Example: 2^30 + 5
    const large = Math.pow(2, 30) + 5;
    bi = new node_forge.jsbn.BigInteger(large);
    // Flip bit 30 (which is currently 1) -> should clear it
    const mask = bi.changeBit(30, (x, y) => x ^ y);
    const expectedMask = new node_forge.jsbn.BigInteger(Math.pow(2, 30));
    const expectedValue = new node_forge.jsbn.BigInteger(5); // only the low bits remain

    // Returned mask must be the high‑order bit that was flipped
    assert.strictEqual(mask.compareTo(expectedMask), 0);
    // Original must now be reduced to the low bits only
    assert.strictEqual(bi.compareTo(expectedValue), 0);
  });

  it('should set, clear and flip bits using custom inline operators', function () {
    const bi0 = new node_forge.jsbn.BigInteger(0);
    const maskSet = bi0.changeBit(3, (x, y) => x | y);
    assert.strictEqual(maskSet.compareTo(new node_forge.jsbn.BigInteger(8)), 0);
    assert.strictEqual(bi0.compareTo(new node_forge.jsbn.BigInteger(8)), 0);

    const bi1 = new node_forge.jsbn.BigInteger(10);
    const maskClear = bi1.changeBit(1, (x, y) => x & ~y);
    assert.strictEqual(maskClear.compareTo(new node_forge.jsbn.BigInteger(2)), 0);
    assert.strictEqual(bi1.compareTo(new node_forge.jsbn.BigInteger(8)), 0);

    const bi2 = new node_forge.jsbn.BigInteger(10);
    const maskFlip = bi2.changeBit(2, (x, y) => x ^ y);
    assert.strictEqual(maskFlip.compareTo(new node_forge.jsbn.BigInteger(4)), 0);
    assert.strictEqual(bi2.compareTo(new node_forge.jsbn.BigInteger(14)), 0);
  });
});
