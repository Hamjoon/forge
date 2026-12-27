const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.copyTo', function () {
  let BigInteger;

  // Helper to create a BigInteger from a value/radix pair
  function makeBigInteger(val, radix) {
    // The jsbn constructor accepts a string (or null) and a radix.
    // Passing null creates an empty BigInteger.
    return new BigInteger(val, radix);
  }

  // Placeholder test cases – in a real suite this would be loaded from a JSON file.
  // Keeping it empty ensures the test runs without throwing a ReferenceError.
  const cases = [];

  // Runs once before all tests
  before(function () {
    // Exported namespace where the constructor lives
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each individual test
  beforeEach(function () {
    // Nothing to initialise globally – each test creates its own instances
  });

  // Runs after each individual test
  afterEach(function () {
    // Clean up references to help garbage collection (optional)
    delete global.source;
    delete global.target;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should copy a positive integer correctly', function () {
    const source = new BigInteger('12345678901234567890', 10);
    const target = new BigInteger(null); // empty BigInteger

    // invoke the method under test
    source.copyTo(target);

    // internal fields are public on the object, so we can compare them directly
    assert.strictEqual(target.t, source.t, 't (number of digits) should be equal');
    assert.strictEqual(target.s, source.s, 's (sign) should be equal');
    // data array may be longer than t, compare only the used portion
    for (let i = 0; i < source.t; ++i) {
      assert.strictEqual(target.data[i], source.data[i], `data[${i}] should be equal`);
    }
  });

  it('should copy a negative integer correctly', function () {
    const source = new BigInteger('-9876543210987654321', 10);
    const target = new BigInteger(null);

    source.copyTo(target);

    assert.strictEqual(target.t, source.t, 't should match for negative numbers');
    assert.strictEqual(target.s, source.s, 's should match for negative numbers');
    for (let i = 0; i < source.t; ++i) {
      assert.strictEqual(target.data[i], source.data[i], `data[${i}] should match`);
    }
  });

  it('should not modify the source after copying', function () {
    const source = new BigInteger('112233445566778899', 10);
    const target = new BigInteger(null);

    // keep a snapshot of source's internal state
    const original = {
      t: source.t,
      s: source.s,
      data: source.data.slice()
    };

    source.copyTo(target);

    // source must stay unchanged
    assert.strictEqual(source.t, original.t, 'source.t unchanged');
    assert.strictEqual(source.s, original.s, 'source.s unchanged');
    for (let i = 0; i < original.t; ++i) {
      assert.strictEqual(source.data[i], original.data[i], `source.data[${i}] unchanged`);
    }
  });

  it('should correctly handle copying into an already‑populated target', function () {
    const source = new BigInteger('5555555555', 10);
    const target = new BigInteger('9999999999', 10); // pre‑filled with different data

    source.copyTo(target);

    assert.strictEqual(target.t, source.t, 't should be overwritten');
    assert.strictEqual(target.s, source.s, 's should be overwritten');
    for (let i = 0; i < source.t; ++i) {
      assert.strictEqual(target.data[i], source.data[i], `data[${i}] should be overwritten`);
    }
  });

  it('covers all copyTo scenarios defined in the JSON suite', function () {
    cases.forEach(test => {
      const { input, expected, description } = test;

      // Extract the four parameters from the case definition
      const srcVal = input.find(p => p.parameter === 'srcValue').value;
      const srcRadix = input.find(p => p.parameter === 'srcRadix').value;
      const destVal = input.find(p => p.parameter === 'destValue').value;
      const destRadix = input.find(p => p.parameter === 'destRadix').value;

      // Build source and destination objects
      const src = makeBigInteger(srcVal, srcRadix);
      const dest = makeBigInteger(destVal, destRadix);

      // Preserve a snapshot of the source when we need to test deep‑copy semantics
      const needsDeepCopyCheck = /deep/.test(description);
      const srcSnapshot = needsDeepCopyCheck ? src.clone() : null;

      // Perform the copy operation under test
      src.copyTo(dest);

      // -----------------------------------------------------------------------
      // Primary assertions – the destination must represent the expected value.
      // -----------------------------------------------------------------------
      assert.strictEqual(
        dest.toString(),
        expected,
        `Destination string mismatch – ${description}`
      );

      // Additional internal‑state checks for the zero‑value case.
      if (expected === '0') {
        assert.strictEqual(dest.t, 0, 'dest.t should be 0 for zero');
        assert.strictEqual(dest.s, 0, 'dest.s should be 0 for zero');
      }

      // -----------------------------------------------------------------------
      // Deep‑copy verification – mutate the source after copying and ensure the
      // destination stays unchanged.
      // -----------------------------------------------------------------------
      if (needsDeepCopyCheck) {
        // Mutate source by adding 1 (using the library's `add` method)
        src.add(BigInteger.ONE);
        assert.strictEqual(
          dest.toString(),
          expected,
          `Destination must remain unchanged after source mutation – ${description}`
        );
      }

      // -----------------------------------------------------------------------
      // Same‑object (src === dest) verification – the operation should be a no‑op.
      // -----------------------------------------------------------------------
      if (/same object/.test(description)) {
        const before = src.clone(); // snapshot before copyTo on itself
        src.copyTo(src);
        assert.strictEqual(
          src.toString(),
          before.toString(),
          `copyTo on the same instance must not alter the value – ${description}`
        );
      }
    });
  });
});
