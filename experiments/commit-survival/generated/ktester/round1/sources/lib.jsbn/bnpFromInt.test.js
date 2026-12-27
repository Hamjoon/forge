const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.fromInt', function () {
  let bigInt; // will hold the instance under test
  // In node-forge's jsbn implementation DBITS is 26 (not 28)
  const DBITS = 26;
  const DV = 1 << DBITS; // 2^26

  beforeEach(function () {
    // Create a fresh BigInteger before each test
    bigInt = new node_forge.jsbn.BigInteger();
  });

  afterEach(function () {
    // Cleanup the reference
    bigInt = null;
  });

  it('should correctly initialise a positive integer', function () {
    const val = 123456;
    bigInt.fromInt(val);

    // Expected internal state
    assert.strictEqual(bigInt.t, 1, 't should be 1 for non‑zero positive integer');
    assert.strictEqual(bigInt.s, 0, 'sign should be 0 for positive integer');
    assert.strictEqual(bigInt.data[0], val, 'data[0] should store the value itself');
  });

  it('should correctly handle zero', function () {
    bigInt.fromInt(0);

    // For zero the implementation sets t = 0
    assert.strictEqual(bigInt.t, 0, 't should be 0 for zero');
    // Sign is non‑negative
    assert.strictEqual(bigInt.s, 0, 'sign should be 0 for zero');
    // data array should be empty / undefined at index 0
    assert.strictEqual(bigInt.data[0], undefined, 'data[0] should be undefined when t == 0');
  });

  it('should correctly handle -1', function () {
    bigInt.fromInt(-1);

    // For -1 the implementation also results in t = 0
    assert.strictEqual(bigInt.t, 0, 't should be 0 for -1');
    assert.strictEqual(bigInt.s, -1, 'sign should be -1 for negative numbers');
    // No data stored because t == 0
    assert.strictEqual(bigInt.data[0], undefined, 'data[0] should be undefined when t == 0');
  });

  it('should correctly initialise a negative integer less than -1', function () {
    const val = -5;
    bigInt.fromInt(val);

    // Expected internal state
    assert.strictEqual(bigInt.t, 1, 't should be 1 for negative values other than -1');
    assert.strictEqual(bigInt.s, -1, 'sign should be -1 for negative integer');
    // The stored value is x + DV
    const expected = val + DV;
    assert.strictEqual(bigInt.data[0], expected,
      `data[0] should be ${expected} (x + DV)`);
  });

  it('should reset previous state when called multiple times', function () {
    // First set a positive value
    bigInt.fromInt(42);
    assert.strictEqual(bigInt.t, 1);
    assert.strictEqual(bigInt.s, 0);
    assert.strictEqual(bigInt.data[0], 42);

    // Then set a negative value less than -1
    bigInt.fromInt(-3);
    assert.strictEqual(bigInt.t, 1);
    assert.strictEqual(bigInt.s, -1);
    assert.strictEqual(bigInt.data[0], -3 + DV);
  });
});
