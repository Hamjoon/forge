const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.toString', function () {
  // Holds a reference to the constructor for convenience
  let BigInteger;

  // Helper to create a BigInteger from a decimal string
  function fromDec(decStr) {
    return new BigInteger(decStr, 10);
  }

  before(function () {
    // Grab the constructor from the exported namespace once
    BigInteger = node_forge.jsbn.BigInteger;
  });

  it('should return decimal representation when called without arguments', function () {
    const bi = new BigInteger('12345678901234567890', 10);
    assert.strictEqual(bi.toString(), '12345678901234567890');
  });

  it('should correctly convert to hexadecimal (radix 16)', function () {
    const bi = new BigInteger('255', 10);
    assert.strictEqual(bi.toString(16), 'ff');
  });

  it('should correctly convert to octal (radix 8)', function () {
    const bi = new BigInteger('64', 10);
    assert.strictEqual(bi.toString(8), '100');
  });

  it('should correctly convert to binary (radix 2)', function () {
    const bi = new BigInteger('13', 10);
    assert.strictEqual(bi.toString(2), '1101');
  });

  it('should correctly convert to base‑32 (radix 32)', function () {
    const bi = new BigInteger('1024', 10);
    // 1024 = 32², so representation is "100" in base‑32
    assert.strictEqual(bi.toString(32), '100');
  });

  it('should correctly convert to base‑4 (radix 4)', function () {
    const bi = new BigInteger('20', 10);
    // 20 decimal = 110 in base‑4
    assert.strictEqual(bi.toString(4), '110');
  });

  it('should prepend a minus sign for negative numbers', function () {
    const bi = new BigInteger('-12345', 10);
    assert.strictEqual(bi.toString(), '-12345');
    assert.strictEqual(bi.toString(16), '-3039');
  });

  it('should return "0" for the zero value across all supported radices', function () {
    const bi = new BigInteger('0', 10);
    const radices = [2, 4, 8, 10, 16, 32];
    radices.forEach(r => {
      assert.strictEqual(bi.toString(r), '0');
    });
  });

  it('bnToString – mixed fast‑path radices', function () {
    // Mapping of radix → {value (decimal string), expected output}
    const cases = [
      { b: 16, value: '-123', expected: '-7b' },
      { b: 8,  value: '134217728', expected: '1000000000' }, // 2^27
      { b: 2,  value: '5', expected: '101' },
      { b: 32, value: '33554432', expected: '100000' }, // 2^25
      { b: 4,  value: '10', expected: '22' },
      { b: 10, value: '12345', expected: '12345' }
    ];

    cases.forEach(c => {
      const bi = fromDec(c.value);
      const result = bi.toString(c.b);
      assert.strictEqual(
        result,
        c.expected,
        `radix ${c.b}: expected "${c.expected}" but got "${result}" for value ${c.value}`
      );
    });
  });

  it('bnToString – zero representation for all supported radices', function () {
    const zero = fromDec('0');
    const radices = [2, 4, 8, 10, 16, 32, 36];
    radices.forEach(b => {
      const result = zero.toString(b);
      assert.strictEqual(result, '0', `radix ${b}: zero should be "0"`);
    });
  });

  it('bnToString – multi‑word fast‑path conversions', function () {
    // 2^30 = 1073741824 decimal
    const value = '1073741824';
    const bi = fromDec(value);
    const cases = [
      { b: 16, expected: '40000000' },
      // Octal representation of 2^30 is "1" followed by ten zeros
      { b: 8,  expected: '10000000000' },
      { b: 2,  expected: '1' + '0'.repeat(30) },
      { b: 32, expected: '1000000' },
      { b: 4,  expected: '1' + '0'.repeat(15) }
    ];
    cases.forEach(c => {
      const result = bi.toString(c.b);
      assert.strictEqual(
        result,
        c.expected,
        `radix ${c.b}: expected "${c.expected}" but got "${result}" for 2^30`
      );
    });
  });

  it('bnToString – invalid radices fall back to toRadix which returns "0"', function () {
    const bi = fromDec('5'); // any positive number works; toRadix will return "0"
    const cases = [
      { b: 1,  expected: '0' },
      { b: 0,  expected: '0' },
      { b: 37, expected: '0' },
      { b: -2, expected: '0' }
    ];
    cases.forEach(c => {
      const result = bi.toString(c.b);
      assert.strictEqual(
        result,
        c.expected,
        `radix ${c.b}: expected fallback "0" but got "${result}"`
      );
    });
  });

  it('bnToString – default radix (decimal) when called without arguments', function () {
    const bi = fromDec('12345');
    const result = bi.toString(); // no radix argument
    assert.strictEqual(result, '12345', 'Default toString() should produce decimal string');
  });

  it('bnToString – negative numbers with explicit and default decimal radix', function () {
    const bi = fromDec('-12345');
    // Explicit radix 10
    const withRadix = bi.toString(10);
    // Default radix (no argument)
    const defaultRadix = bi.toString();

    assert.strictEqual(withRadix, '-12345', 'Negative number with radix 10 should be prefixed with "-"');
    assert.strictEqual(defaultRadix, '-12345', 'Negative number with default radix should be prefixed with "-"');
  });

  it('bnToString – fallback path for large radix (36)', function () {
    const bi = fromDec('123456789');
    const result = bi.toString(36);
    assert.strictEqual(result, '21i3v9', 'Radix 36 conversion should match expected string');
  });
});
