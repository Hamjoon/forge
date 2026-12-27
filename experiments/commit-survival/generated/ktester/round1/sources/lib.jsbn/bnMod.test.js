const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.mod', function () {
  // Shared variables for the suite
  let BigInteger;

  before(function () {
    // Grab the constructor from the exported namespace once
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // No per‑test state needed yet; placeholder kept for future extensions
  beforeEach(function () {});

  // Nothing to clean up after each test
  afterEach(function () {});

  // Suite‑wide teardown – nothing required
  after(function () {});

  it('should return the correct remainder for positive numbers', function () {
    const a = new BigInteger('12345'); // 12345
    const m = new BigInteger('100');   // modulus 100
    const r = a.mod(m);                // expected 45
    assert.strictEqual(r.toString(10), '45');
  });

  it('should return a positive remainder for negative numbers', function () {
    const a = new BigInteger('-12345'); // -12345
    const m = new BigInteger('100');    // modulus 100
    const r = a.mod(m);                 // expected 55 because -12345 ≡ 55 (mod 100)
    assert.strictEqual(r.toString(10), '55');
  });

  it('should return the original number when modulus is larger', function () {
    const a = new BigInteger('123');   // 123
    const m = new BigInteger('1000');  // modulus 1000
    const r = a.mod(m);                // expected 123
    assert.strictEqual(r.toString(10), '123');
  });

  it('should return zero when modulus is 1', function () {
    const a = new BigInteger('987654321');
    const m = new BigInteger('1');
    const r = a.mod(m);
    assert.strictEqual(r.toString(10), '0');
  });

  it('should return zero when modulus is zero (no exception is thrown)', function () {
    const a = new BigInteger('42');
    const m = new BigInteger('0'); // zero modulus
    const r = a.mod(m);
    // According to the implementation, the result is a zero‑length bigint,
    // which stringifies to "0".
    assert.strictEqual(r.toString(10), '0');
  });
});
