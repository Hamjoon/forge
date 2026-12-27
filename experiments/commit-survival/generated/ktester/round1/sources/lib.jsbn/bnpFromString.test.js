const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.fromString', function () {
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Exported by node-forge
    BigInteger = node_forge.jsbn.BigInteger;
    // sanity check that the constructor exists
    assert.ok(typeof BigInteger === 'function', 'BigInteger constructor should be available');
  });

  // Runs before each test
  beforeEach(function () {
    // Nothing special needed for each test right now
  });

  // Runs after each test
  afterEach(function () {
    // No resources to clean up
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should parse a decimal string correctly', function () {
    const bi = new BigInteger();
    bi.fromString('12345', 10);
    assert.strictEqual(bi.toString(10), '12345');
  });

  it('should parse a hexadecimal string correctly', function () {
    const bi = new BigInteger();
    bi.fromString('ff', 16);
    // toString(16) returns lowercase letters
    assert.strictEqual(bi.toString(16), 'ff');
  });

  it('should parse a binary string correctly', function () {
    const bi = new BigInteger();
    bi.fromString('1010', 2);
    assert.strictEqual(bi.toString(10), '10');
  });

  it('should parse an octal string correctly', function () {
    const bi = new BigInteger();
    bi.fromString('17', 8);
    assert.strictEqual(bi.toString(10), '15');
  });

  it('should handle negative numbers', function () {
    const bi = new BigInteger();
    bi.fromString('-42', 10);
    assert.strictEqual(bi.toString(10), '-42');
  });

  it('should interpret non‑numeric characters as their numeric value (e.g., a=10, b=11)', function () {
    const bi = new BigInteger();
    bi.fromString('12a3b4', 10); // letters are interpreted as values >9
    // The resulting value is 130414 (1·10⁵ + 2·10⁴ + 10·10³ + 3·10² + 11·10 + 4)
    assert.strictEqual(bi.toString(10), '130414');
  });

  it('should accept a byte array when radix is 256', function () {
    const bi = new BigInteger();
    // 0x01 0x00 => 256 decimal
    const byteArray = [0x01, 0x00];
    bi.fromString(byteArray, 256);
    assert.strictEqual(bi.toString(10), '256');
  });

  it('should correctly handle leading zero bytes in a byte array', function () {
    const bi = new BigInteger();
    const byteArray = [0x00, 0x01]; // also 1
    bi.fromString(byteArray, 256);
    assert.strictEqual(bi.toString(10), '1');
  });

  it('bnpFromString comprehensive cases', function () {
    // Helper to create an object whose length getter throws.
    const lengthErrorObj = {
      get length() {
        throw new Error('Length access error');
      }
    };

    const cases = [
      {
        description: 'Parse a hexadecimal string (radix 16) without a sign.',
        s: '1a2b',
        b: 16,
        expected: '6699'
      },
      {
        description: 'Parse an octal string (radix 8).',
        s: '12345',
        b: 8,
        expected: '5349'
      },
      {
        description: 'Parse a byte‑array (radix 256) little‑endian.',
        s: [0x01, 0x02],
        b: 256,
        expected: '258'
      },
      {
        description: 'Parse a binary string (radix 2).',
        s: '101101',
        b: 2,
        expected: '45'
      },
      {
        description: 'Parse a base‑32 string (radix 32).',
        s: '1v',
        b: 32,
        expected: '63'
      },
      {
        description: 'Parse a base‑4 string (radix 4).',
        s: '321',
        b: 4,
        expected: '57'
      },
      {
        description: 'Unsupported radix (10) triggers fallback to fromRadix.',
        s: '12345',
        b: 10,
        expected: '12345'
      },
      {
        description: 'Hexadecimal string with a leading minus sign.',
        s: '-1a',
        b: 16,
        expected: '-26'
      },
      {
        description: 'Byte‑array where the most‑significant byte has the high bit set (sign‑extension to -1).',
        s: [0xFF],
        b: 256,
        expected: '-1'
      },
      {
        description: 'Hex string containing whitespace characters.',
        s: '   7F  ',
        b: 16,
        expected: '127'
      },
      {
        description: 'Hexadecimal string with uppercase letters.',
        s: '1A2B',
        b: 16,
        expected: '6699'
      },
      {
        description: 'A leading plus sign is ignored.',
        s: '+1A',
        b: 16,
        expected: '26'
      },
      {
        description: 'Empty string with an unsupported radix falls back to fromRadix, returning zero.',
        s: '',
        b: 10,
        expected: '0'
      },
      {
        description: 'Binary string containing whitespace and an invalid digit (2).',
        s: ' 1011 2 01 ',
        b: 2,
        // Invalid digit '2' is treated as zero by the implementation.
        expected: '89'
      },
      {
        description: 'Octal string with leading zeros.',
        s: '000123',
        b: 8,
        expected: '83'
      },
      {
        description: 'Base‑4 string containing an invalid character (a).',
        s: '3a2',
        b: 4,
        // Invalid character 'a' is treated as zero.
        expected: '14'
      },
      {
        description: 'Base‑32 string using an uppercase character.',
        s: 'V',
        b: 32,
        expected: '31'
      },
      {
        description: 'Empty byte‑array (radix 256) should produce zero.',
        s: [],
        b: 256,
        expected: '0'
      },
      {
        description: 'Multi‑byte little‑endian array without sign‑extension.',
        s: [0x01, 0x02, 0x03],
        b: 256,
        expected: '197121'
      },
      {
        description: 'Byte‑array where the most‑significant byte has the high bit set and additional bytes follow; sign‑extension forces -1.',
        s: [0xFF, 0x01],
        b: 256,
        expected: '-1'
      },
      {
        description: 'Unsupported radix 36 triggers fallback; "z" maps to 35.',
        s: 'z',
        b: 36,
        expected: '35'
      },
      {
        description: 'Negative zero should be normalized to zero after parsing.',
        s: '-0',
        b: 10,
        expected: '0'
      },
      {
        description: 'Large hexadecimal string (30 “F”s) => 2^120‑1.',
        s: 'FFFFFFFFFFFFFFFFFFFFFFFFFFFF',
        b: 16,
        expected: '1329227995784915872903807060280344575'
      },
      {
        description: 'Binary string containing only invalid characters results in zero.',
        s: 'abc',
        b: 2,
        expected: '0'
      },
      {
        description: 'Octal string with whitespace and a leading minus sign.',
        s: ' - 17 ',
        b: 8,
        expected: '-15'
      },
      {
        description: 'Calling bnpFromString with a null string throws TypeError.',
        s: null,
        b: 16,
        expectedError: 'TypeError'
      },
      {
        description: 'Calling bnpFromString with undefined string throws TypeError.',
        s: undefined,
        b: 2,
        expectedError: 'TypeError'
      },
      {
        description: 'Numeric value as input throws TypeError.',
        s: 12345,
        b: 10,
        expectedError: 'TypeError'
      },
      {
        description: 'Object whose length getter throws propagates the error.',
        s: lengthErrorObj,
        b: 16,
        expectedError: 'Error'
      },
      {
        description: 'Passing a null radix leads to a TypeError during parsing.',
        s: '123',
        b: null,
        expectedError: 'TypeError'
      }
    ];

    cases.forEach((c) => {
      const bi = new BigInteger();

      if (c.expectedError) {
        // Determine the constructor to expect
        const ExpectedCtor = c.expectedError === 'TypeError' ? TypeError : Error;
        assert.throws(() => bi.fromString(c.s, c.b), ExpectedCtor, c.description);
      } else {
        // Normal successful parsing
        bi.fromString(c.s, c.b);
        // All successful expectations are decimal strings
        assert.strictEqual(bi.toString(10), c.expected, c.description);
      }
    });
  });
});
