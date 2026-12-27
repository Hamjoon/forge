const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.clamp', function () {
  // No global setup needed
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should remove an extra zero high digit for positive numbers', function () {
    const BigInt = node_forge.jsbn.BigInteger;
    const bi = new BigInt('1'); // positive 1 (use string to avoid rng requirement)

    // artificially add an extra most‑significant digit that equals the sign extension (0)
    bi.t = 2;
    bi.data[1] = 0;

    // sanity check before clamp
    assert.strictEqual(bi.t, 2);
    assert.strictEqual(bi.data[1], 0);
    assert.strictEqual(bi.s & bi.DM, 0); // sign extension for positive numbers

    bi.clamp();

    // the extra digit should be removed
    assert.strictEqual(bi.t, 1);
  });

  it('should remove an extra sign‑extension digit for negative numbers', function () {
    const BigInt = node_forge.jsbn.BigInteger;
    const bi = new BigInt('-5'); // negative 5

    // sign extension for negative numbers is DM (all bits set)
    const signExt = bi.s & bi.DM;

    // artificially add an extra most‑significant digit that equals the sign extension
    bi.t = 2;
    bi.data[1] = signExt;

    // sanity check before clamp
    assert.strictEqual(bi.t, 2);
    assert.strictEqual(bi.data[1], signExt);
    assert.strictEqual(signExt, bi.DM);

    bi.clamp();

    // the extra digit should be removed
    assert.strictEqual(bi.t, 1);
  });

  it('should not change t when the high digit differs from the sign extension', function () {
    const BigInt = node_forge.jsbn.BigInteger;
    const bi = new BigInt('12345'); // positive number (string)

    // add an extra high digit that is NOT equal to the sign extension (which is 0)
    bi.t = 2;
    bi.data[1] = 0x123; // arbitrary non‑zero value

    // sanity check before clamp
    assert.strictEqual(bi.t, 2);
    assert.notStrictEqual(bi.data[1], 0);
    assert.strictEqual(bi.s & bi.DM, 0); // sign extension for positive numbers

    bi.clamp();

    // t should stay the same because the high digit is significant
    assert.strictEqual(bi.t, 2);
  });

  it('should collapse a zero value with extra leading zeros to t === 0', function () {
    const BigInt = node_forge.jsbn.BigInteger;
    const bi = new BigInt('0'); // zero (string)

    // force an artificial representation with two zero digits
    bi.t = 2;
    bi.data[0] = 0;
    bi.data[1] = 0;
    bi.s = 0; // sign for zero

    // sanity check before clamp
    assert.strictEqual(bi.t, 2);
    assert.strictEqual(bi.data[0], 0);
    assert.strictEqual(bi.data[1], 0);
    assert.strictEqual(bi.s & bi.DM, 0);

    bi.clamp();

    // zero should have t reduced to 0
    assert.strictEqual(bi.t, 0);
  });

  it('basic scenario: does not trim when top digit differs from sign extension', function () {
    const BigInt = node_forge.jsbn.BigInteger;
    const bi = new BigInt('5'); // data[0] = 5, t = 1, s = 0 (string)

    // sanity
    assert.strictEqual(bi.t, 1);
    assert.strictEqual(bi.data[0], 5);
    assert.strictEqual(bi.s & bi.DM, 0);

    bi.clamp();

    // t must stay 1 because the high digit (5) is not equal to the sign extension (0)
    assert.strictEqual(bi.t, 1);
  });

  it('throws TypeError when this.data is undefined (missingData)', function () {
    const clamp = node_forge.jsbn.BigInteger.prototype.clamp;
    // object mimics a BigInteger but lacks the `data` array
    const malformed = { t: 1, s: 0 };
    assert.throws(() => clamp.call(malformed), TypeError);
  });

  it('throws TypeError when this.t > 0 but this.data is undefined (invalidT)', function () {
    const clamp = node_forge.jsbn.BigInteger.prototype.clamp;
    // object mimics a BigInteger with a positive `t` but no `data`
    const malformed = { t: 3, s: 0 };
    assert.throws(() => clamp.call(malformed), TypeError);
  });
});
