const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.xor', function () {
  // BigInteger shortcut
  const BigInteger = node_forge.jsbn.BigInteger;

  // values that will be (re)created for every test
  let a, b, c, d;

  before(function () {
    // No global initialization needed
  });

  beforeEach(function () {
    // Positive test numbers (hex strings)
    a = new BigInteger('1234', 16); // 0x1234
    b = new BigInteger('ABCD', 16); // 0xABCD
    c = new BigInteger('0', 16);    // zero
    d = new BigInteger('FFFFFFFF', 16); // 0xFFFFFFFF (fits in one digit for dbits=28)
  });

  afterEach(function () {
    // Release references – helps garbage collection in long test suites
    a = b = c = d = null;
  });

  after(function () {
    // No teardown required
  });

  it('xor with zero returns the same number', function () {
    const result = a.xor(c);
    assert.strictEqual(result.toString(16), a.toString(16));
  });

  it('xor a number with itself yields zero', function () {
    const result = b.xor(b);
    // Zero is represented as an empty digit array; toString(16) yields "0"
    assert.strictEqual(result.toString(16), '0');
  });

  it('xor two different numbers produces the correct result', function () {
    // 0x1234 xor 0xABCD = 0xB9F9
    const expectedHex = (0x1234 ^ 0xABCD).toString(16).toUpperCase();
    const result = a.xor(b);
    assert.strictEqual(result.toString(16).toUpperCase(), expectedHex);
  });

  it('xor works correctly across multiple digits (larger numbers)', function () {
    // Use a 64‑bit value split across two digits (dbits = 28)
    const big1 = new BigInteger('123456789ABCDEF0', 16);
    const big2 = new BigInteger('0FEDCBA987654321', 16);
    // Compute expected result using native BigInt for reliability
    const expected = (BigInt('0x123456789ABCDEF0') ^ BigInt('0x0FEDCBA987654321')).toString(16);
    const result = big1.xor(big2);
    assert.strictEqual(
      result.toString(16).replace(/^0+/, ''),
      expected.replace(/^0+/, '')
    );
  });

  it('xor with a negative number follows two‑s complement rules', function () {
    const pos = new BigInteger('7F', 16); // 0x7F = 127
    const neg = pos.negate(); // -127

    const result = pos.xor(neg);

    // Compute the expected value using native BigInt (which follows two's‑complement semantics)
    const expectedHex = (BigInt('0x7F') ^ -BigInt('0x7F')).toString(16);
    const expected = new BigInteger(expectedHex, 16);

    assert.strictEqual(result.equals(expected), true);
  });
});
