const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.clone', function () {
  let BigInteger;

  // Runs once before all tests in this block
  before(function () {
    // The jsbn library is exported under node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
    // sanity check that the constructor exists
    assert.ok(typeof BigInteger === 'function', 'BigInteger constructor should be available');
  });

  // Runs before each test
  beforeEach(function () {
    // No per‑test state to initialise at the moment.
  });

  // Runs after each test
  afterEach(function () {
    // No per‑test cleanup required.
  });

  // Runs once after all tests in this block
  after(function () {
    // Nothing to clean up.
  });

  it('should return a new BigInteger instance that is equal to the original (zero)', function () {
    // Construct using string + radix to avoid the rng‑related constructor overload
    const original = new BigInteger('0', 10);
    const copy = original.clone();

    // The clone must be a distinct object
    assert.notStrictEqual(copy, original, 'clone should not be the same reference');

    // The values must be equal
    assert.ok(copy.equals(original), 'clone should be equal to the original');

    // The clone should be an instance of BigInteger
    assert.ok(copy instanceof BigInteger, 'clone should be an instance of BigInteger');
  });

  it('should correctly clone a positive number', function () {
    const original = new BigInteger('123456789', 10);
    const copy = original.clone();

    assert.notStrictEqual(copy, original, 'clone should be a different object');
    assert.ok(copy.equals(original), 'clone should have the same value as original');

    // Mutate the clone and ensure the original stays unchanged
    const one = new BigInteger('1', 10);
    const mutatedClone = copy.add(one); // add returns a new BigInteger, original clone unchanged
    assert.ok(mutatedClone.equals(new BigInteger('123456790', 10)), 'mutated clone should reflect addition');
    assert.ok(copy.equals(original), 'original clone should remain unchanged after mutation');
  });

  it('should correctly clone a negative number', function () {
    const original = new BigInteger('-42', 10);
    const copy = original.clone();

    assert.notStrictEqual(copy, original, 'clone should be a different object');
    assert.ok(copy.equals(original), 'clone should be equal to the original negative value');

    // Verify that modifying the clone does not affect the original
    const two = new BigInteger('2', 10);
    const clonedMinusTwo = copy.subtract(two);
    assert.ok(clonedMinusTwo.equals(new BigInteger('-44', 10)), 'clone after subtraction should be correct');
    assert.ok(copy.equals(original), 'original should stay unchanged after clone mutation');
  });

  it('clone should preserve internal representation (byte array)', function () {
    // Create a number from a byte array (radix 256)
    const bytes = [0x01, 0xff, 0x00, 0x7f];
    const original = new BigInteger(bytes, 256);
    const copy = original.clone();

    assert.ok(copy.equals(original), 'clone from byte array should be equal');
    // Convert both to byte arrays and compare
    assert.deepStrictEqual(
      original.toByteArray(),
      copy.toByteArray(),
      'byte array representation should be identical after cloning'
    );
  });

  it('should throw TypeError when called with null as this', function () {
    // Grab the prototype method directly
    const cloneFn = BigInteger.prototype.clone;
    // Expect a TypeError because `this` is null and `copyTo` cannot be accessed
    assert.throws(
      () => cloneFn.call(null),
      err => err instanceof TypeError && /copyTo/.test(err.message),
      'Calling clone with null this should throw a TypeError mentioning copyTo'
    );
  });
});
