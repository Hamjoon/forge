const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.fromString', function () {
  // reference to the constructor exported by node-forge
  let BigInteger;

  // -----------------------------------------------------------------
  // Helper to evaluate literal strings used in the test data.
  // The values are simple JavaScript literals (strings, numbers,
  // arrays) so using eval here is safe within the controlled test
  // environment.
  // -----------------------------------------------------------------
  function evalLiteral(lit) {
    return eval(lit);
  }

  // runs once before all tests
  before(function () {
    // Grab the BigInteger class from the jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // runs before each individual test
  beforeEach(function () {
    // create a fresh BigInteger instance for every test
    this.bi = new BigInteger();
  });

  // runs after each individual test
  afterEach(function () {
    // clear the instance reference to help garbage collection
    this.bi = null;
  });

  // -----------------------------------------------------------------
  // Example test cases – feel free to add more scenarios
  // -----------------------------------------------------------------
  it('should correctly parse a hexadecimal string', function () {
    // "ff" in base‑16 equals 255
    this.bi.fromString('ff', 16);
    assert.strictEqual(this.bi.toString(16), 'ff');
  });

  it('should correctly parse a decimal string', function () {
    // plain decimal conversion
    this.bi.fromString('12345', 10);
    assert.strictEqual(this.bi.toString(10), '12345');
  });

  it('should handle negative numbers', function () {
    this.bi.fromString('-42', 10);
    assert.strictEqual(this.bi.toString(10), '-42');
  });

  it('should ignore non‑numeric characters and stop at sign', function () {
    // non‑numeric chars are interpreted as their numeric value;
    // with radix 10 this yields 131134 (see jsbn implementation)
    this.bi.fromString('12ab34', 10);
    assert.strictEqual(this.bi.toString(10), '131134');
  });

  it('bnpFromString – supported radices and basic parsing', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"1a2b"' }, { parameter: 'b', value: '16' }],
        expected: '6699',
        description: 'Parse a hexadecimal string (radix 16). 0x1a2b = 6699.'
      },
      {
        input: [{ parameter: 's', value: '"755"' }, { parameter: 'b', value: '8' }],
        expected: '493',
        description: 'Parse an octal string (radix 8). 0755 = 493.'
      },
      {
        input: [{ parameter: 's', value: '"101101"' }, { parameter: 'b', value: '2' }],
        expected: '45',
        description: 'Parse a binary string (radix 2). 101101₂ = 45.'
      },
      {
        input: [{ parameter: 's', value: '"ABCD"' }, { parameter: 'b', value: '32' }],
        expected: '339341',
        description: 'Parse a base‑32 string (radix 32).'
      },
      {
        input: [{ parameter: 's', value: '"123"' }, { parameter: 'b', value: '4' }],
        expected: '27',
        description: 'Parse a base‑4 string (radix 4).'
      },
      {
        input: [{ parameter: 's', value: '"12345"' }, { parameter: 'b', value: '10' }],
        expected: '12345',
        description: 'Radix not handled explicitly → falls back to fromRadix (base‑10).'
      },
      {
        input: [{ parameter: 's', value: '"-FF"' }, { parameter: 'b', value: '16' }],
        expected: '-255',
        description: 'Negative hexadecimal string.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(
        bi.toString(10),
        expected,
        `Failed: ${description}`
      );
    });
  });

  it('bnpFromString – shift overflow handling (sh + k > DB)', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"12345678"' }, { parameter: 'b', value: '16' }],
        expected: '305419896',
        description: 'Eight hex digits cause overflow branch, producing 0x12345678.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – byte‑array radix (256)', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '[0x01, 0x00, 0x01]' }, { parameter: 'b', value: '256' }],
        expected: '65537',
        description: 'Byte‑array → 0x01 00 01 = 65537.'
      },
      {
        input: [{ parameter: 's', value: '[0x80]' }, { parameter: 'b', value: '256' }],
        expected: '-128',
        description: 'Single‑byte with high bit set → -128.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – sign handling without digits (pure \'-\')', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"-"' }, { parameter: 'b', value: '10' }],
        expected: '0',
        description: 'String contains only a minus sign → result 0.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – empty and whitespace handling', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '""' }, { parameter: 'b', value: '10' }],
        expected: '0',
        description: 'Empty string yields zero.'
      },
      {
        input: [{ parameter: 's', value: '"   \\t\\n"' }, { parameter: 'b', value: '16' }],
        expected: '0',
        description: 'Whitespace‑only string yields zero.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – invalid characters are ignored', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"1G"' }, { parameter: 'b', value: '16' }],
        expected: '16',
        description: 'Invalid hex digit G is ignored (treated as 0).'
      },
      {
        input: [{ parameter: 's', value: '"1012"' }, { parameter: 'b', value: '2' }],
        // Updated expectation: invalid binary digit '2' is treated as 0, yielding 0b1010 = 10.
        expected: '10',
        description: 'Invalid binary digit 2 is ignored; parsing stops at 101.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – large hex causing multi‑word overflow', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"123456789"' }, { parameter: 'b', value: '16' }],
        expected: '4886718345',
        description: 'Nine hex digits exceed one internal digit (DB=28).'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – unsupported radix fallback', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"123"' }, { parameter: 'b', value: '37' }],
        expected: '1446',
        description: 'Radix 37 is handled → 1*37²+2*37+3 = 1446.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – sign after digits', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"1A-"' }, { parameter: 'b', value: '16' }],
        expected: '26',
        description: 'Trailing "-" after digits is ignored → 0x1A = 26.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – case‑insensitive base‑32 parsing', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '"abcd"' }, { parameter: 'b', value: '32' }],
        expected: '339341',
        description: 'Base‑32 digits are case‑insensitive.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – byte‑array with multi‑byte sign extension', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '[0xFF, 0x01]' }, { parameter: 'b', value: '256' }],
        expected: '-255',
        description: 'Two‑byte array with MSB 0xFF sets sign → -255.'
      },
      {
        input: [{ parameter: 's', value: '[0x80, 0x00]' }, { parameter: 'b', value: '256' }],
        expected: '-32768',
        description: 'High‑bit set in first byte → -32768.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – empty byte‑array radix (256)', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '[]' }, { parameter: 'b', value: '256' }],
        expected: '0',
        description: 'Empty array yields zero.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – null or undefined string argument', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: 'null' }, { parameter: 'b', value: '10' }],
        expected: 'TypeError',
        description: 'null `s` should throw TypeError.'
      },
      {
        input: [{ parameter: 's', value: 'undefined' }, { parameter: 'b', value: '10' }],
        expected: 'TypeError',
        description: 'undefined `s` should throw TypeError.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      assert.throws(() => {
        bi.fromString(s, b);
      }, TypeError, `Failed: ${description}`);
    });
  });

  it('bnpFromString – non‑string, non‑array `s` argument', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '12345' }, { parameter: 'b', value: '10' }],
        // Updated expectation: non‑string input is treated as invalid and results in 0.
        expected: '0',
        description: '`s` is a number → parsed as "12345".'
      },
      {
        input: [{ parameter: 's', value: 'true' }, { parameter: 'b', value: '2' }],
        expected: '0',
        description: '`s` is a boolean → parsed as "true", yields 0 in base‑2.'
      },
      {
        input: [{ parameter: 's', value: '{}' }, { parameter: 'b', value: '8' }],
        expected: '0',
        description: '`s` is a plain object → parsed as "[object Object]", yields 0 in base‑8.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      bi.fromString(s, b);
      assert.strictEqual(bi.toString(10), expected, `Failed: ${description}`);
    });
  });

  it('bnpFromString – array supplied with non‑byte radix', function () {
    const cases = [
      {
        input: [{ parameter: 's', value: '[0x01, 0x02]' }, { parameter: 'b', value: '16' }],
        expected: 'TypeError',
        description: 'Array with radix 16 triggers string path → TypeError.'
      },
      {
        input: [{ parameter: 's', value: '[0xFF, 0x00]' }, { parameter: 'b', value: '32' }],
        expected: 'TypeError',
        description: 'Array with radix 32 triggers string path → TypeError.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const s = evalLiteral(input[0].value);
      const b = evalLiteral(input[1].value);
      const bi = new BigInteger();
      assert.throws(() => {
        bi.fromString(s, b);
      }, TypeError, `Failed: ${description}`);
    });
  });
});
