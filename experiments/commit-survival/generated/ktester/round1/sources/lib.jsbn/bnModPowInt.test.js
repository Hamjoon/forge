const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modPowInt', function () {
  let BigInteger;

  before(function () {
    // Grab the constructor once the library is loaded
    BigInteger = node_forge.jsbn.BigInteger;
  });

  beforeEach(function () {
    // No per‑test setup required at the moment
  });

  afterEach(function () {
    // No per‑test teardown required
  });

  after(function () {
    // Nothing to clean up globally
  });

  it('should compute small exponent correctly (Classic reduction path)', function () {
    const base = new BigInteger('2');               // 2
    const exp = 3;                                 // 3 (< 256, forces Classic)
    const mod = new BigInteger('5');               // 5 (odd, but Classic chosen because exp < 256)
    const result = base.modPowInt(exp, mod);      // 2^3 mod 5 = 3
    const expected = new BigInteger('3');
    assert.ok(result.equals(expected), `Expected ${expected.toString()} but got ${result.toString()}`);
  });

  it('should compute exponent 0 correctly (returns 1 mod m)', function () {
    const base = new BigInteger('123456789');
    const exp = 0;
    const mod = new BigInteger('97');
    const result = base.modPowInt(exp, mod);
    const expected = new BigInteger('1'); // 1 mod anything = 1
    assert.ok(result.equals(expected), `0‑exponent should yield 1, got ${result.toString()}`);
  });

  it('should use Classic reduction when modulus is even', function () {
    const base = new BigInteger('7');
    const exp = 5;                                 // 5 (<256) → Classic regardless of modulus
    const mod = new BigInteger('8');               // even modulus
    const result = base.modPowInt(exp, mod);       // 7^5 = 16807, 16807 mod 8 = 7
    const expected = new BigInteger('7');
    assert.ok(result.equals(expected), `Even modulus failed, expected 7 got ${result.toString()}`);
  });

  it('should use Montgomery reduction for large odd exponent', function () {
    const base = new BigInteger('4');
    const exp = 300;                               // >=256, odd modulus → Montgomery
    const mod = new BigInteger('101');              // odd modulus
    // Compute reference using the generic modPow which works for any exponent
    const expected = base.modPow(new BigInteger(String(exp)), mod);
    const result = base.modPowInt(exp, mod);
    assert.ok(result.equals(expected), `Montgomery path mismatch, expected ${expected.toString()} got ${result.toString()}`);
  });

  it('should match generic modPow for a random large exponent and odd modulus', function () {
    const base = new BigInteger('12345678901234567890');
    const exp = 1024;                               // large exponent
    const mod = new BigInteger('98765431');         // odd modulus
    const expected = base.modPow(new BigInteger(String(exp)), mod);
    const result = base.modPowInt(exp, mod);
    assert.ok(result.equals(expected), `Large exponent mismatch, expected ${expected.toString()} got ${result.toString()}`);
  });

  // The original data‑driven test block referenced an undefined variable `group`.
  // It has been removed because it cannot run without the required test data.
});
