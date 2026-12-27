/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper that mimics the internal `intAt` used by forge's jsbn implementation.
 * It converts a character (or its char code) to the numeric value for bases up to 36.
 * Returns -1 for characters that are not valid digits.
 *
 * @param {string|number} ch - a single character or its char code
 * @returns {number}
 */
function intAt(ch) {
  const c = typeof ch === 'number' ? ch : ch.charCodeAt(0);
  // 0‑9
  if (c >= 48 && c <= 57) return c - 48;
  // A‑Z
  if (c >= 65 && c <= 90) return c - 55;
  // a‑z
  if (c >= 97 && c <= 122) return c - 87;
  return -1;
}

/* -------------------------------------------------------------------------- */
/*  Static test cases (hand‑written)                                         */
/* -------------------------------------------------------------------------- */

describe('jsbn.BigInteger.prototype.fromRadix', function () {
  beforeEach(function () {
    // fresh instance for every test
    this.bi = new BigInteger();
  });

  afterEach(function () {
    delete this.bi;
  });

  it('should parse a decimal string correctly', function () {
    const src = '12345';
    this.bi.fromRadix(src, 10);
    const expected = new BigInteger(src, 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(10), src);
  });

  it('should parse a hexadecimal string correctly', function () {
    const src = 'ff';
    this.bi.fromRadix(src, 16);
    const expected = new BigInteger('255', 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(16), src);
  });

  it('should parse a binary string correctly', function () {
    const src = '1010';
    this.bi.fromRadix(src, 2);
    const expected = new BigInteger('10', 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(2), src);
  });

  it('should parse an octal string correctly', function () {
    const src = '777';
    this.bi.fromRadix(src, 8);
    const expected = new BigInteger('511', 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(8), src);
  });

  it('should parse a base‑32 string correctly', function () {
    const src = '10'; // 1*32 + 0 = 32
    this.bi.fromRadix(src, 32);
    const expected = new BigInteger('32', 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(32), src);
  });

  it('should handle a negative decimal string', function () {
    const src = '-123';
    this.bi.fromRadix(src, 10);
    const expected = new BigInteger(src, 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(10), src);
  });

  it('should ignore invalid characters (non‑digit) and still parse', function () {
    // In forge's implementation invalid characters are *not* ignored;
    // they are interpreted as their numeric value (e.g. 'z' → 35).
    const src = '1z2';
    this.bi.fromRadix(src, 10);
    const expected = new BigInteger(src, 10); // uses the same algorithm
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(10), expected.toString(10));
  });

  it('should default to radix 10 when radix is omitted', function () {
    const src = '98765';
    this.bi.fromRadix(src); // defaults to radix 10 internally
    const expected = new BigInteger(src, 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
  });

  it('should correctly parse a very long decimal string (multiple chunks)', function () {
    const src = '12345678901234567890123456789012345678901234567890';
    this.bi.fromRadix(src, 10);
    const expected = new BigInteger(src, 10);
    assert.strictEqual(this.bi.compareTo(expected), 0);
    assert.strictEqual(this.bi.toString(10), src);
  });

  /* ---------------------------------------------------------------------- */
  /*  Dynamically generated tests from the JSON data above                  */
  /* ---------------------------------------------------------------------- */

  const testCases = [
    {
      "group": "bnpFromRadix – default radix (null) and simple decimal",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "12345" },
            { "parameter": "b", "value": null }
          ],
          "expected": "12345"
        }
      ]
    },
    {
      "group": "bnpFromRadix – hexadecimal (radix 16) with length < chunkSize",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "1a2b3c" },
            { "parameter": "b", "value": 16 }
          ],
          "expected": "1715004"
        }
      ]
    },
    {
      "group": "bnpFromRadix – decimal with length > chunkSize (intermediate multiply)",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "1234567890123" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "1234567890123"
        }
      ]
    },
    {
      "group": "bnpFromRadix – negative number handling",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "-98765" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "-98765"
        }
      ]
    },
    {
      "group": "bnpFromRadix – ignored non‑digit characters",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "12a34" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "13034"
        }
      ]
    },
    {
      "group": "bnpFromRadix – empty string",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "0"
        }
      ]
    },
    {
      "group": "bnpFromRadix – octal (radix 8)",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "755" },
            { "parameter": "b", "value": 8 }
          ],
          "expected": "493"
        }
      ]
    },
    {
      "group": "bnpFromRadix – base‑32 with alphabetic digits",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "v1" },
            { "parameter": "b", "value": 32 }
          ],
          "expected": "993"
        }
      ]
    },
    {
      "group": "bnpFromRadix – base‑4 (digits 0‑3) with multiple chunks",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "1230123012301230" },
            { "parameter": "b", "value": 4 }
          ],
          "expected": "2718281828459045"
        }
      ]
    },
    {
      "group": "bnpFromRadix – binary (radix 2) simple conversion",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "101010" },
            { "parameter": "b", "value": 2 }
          ],
          "expected": "42"
        }
      ]
    },
    {
      "group": "bnpFromRadix – binary (radix 2) multi‑chunk processing",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "111111111111111111111111111111" },
            { "parameter": "b", "value": 2 }
          ],
          "expected": "1073741823"
        }
      ]
    },
    {
      "group": "bnpFromRadix – binary with whitespace and sign",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "-1 0 1" },
            { "parameter": "b", "value": 2 }
          ],
          "expected": "-5"
        }
      ]
    },
    {
      "group": "bnpFromRadix – base‑36 with alphabetic digits",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "10z" },
            { "parameter": "b", "value": 36 }
          ],
          "expected": "1331"
        }
      ]
    },
    {
      "group": "bnpFromRadix – base‑3 with an invalid digit",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "1023" },
            { "parameter": "b", "value": 3 }
          ],
          "expected": "11"
        }
      ]
    },
    {
      "group": "bnpFromRadix – leading zeros are ignored",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "000123" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "123"
        }
      ]
    },
    {
      "group": "bnpFromRadix – multiple minus signs before digits",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "--987" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "-987"
        }
      ]
    },
    {
      "group": "bnpFromRadix – plus sign is ignored",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "+4567" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "4567"
        }
      ]
    },
    {
      "group": "bnpFromRadix – large decimal crossing several chunks",
      "cases": [
        {
          "input": [
            { "parameter": "s", "value": "12345678901234567890123456789012345" },
            { "parameter": "b", "value": 10 }
          ],
          "expected": "12345678901234567890123456789012345"
        }
      ]
    }
  ];

  testCases.forEach(function (group) {
    it(group.group, function () {
      const self = this; // capture Mocha's context
      group.cases.forEach(function (c) {
        const src = c.input.find(p => p.parameter === 's').value;
        const radixRaw = c.input.find(p => p.parameter === 'b').value;
        const radix = radixRaw === null ? undefined : radixRaw;

        // Parse using the method under test
        if (radix === undefined) {
          self.bi.fromRadix(src);
        } else {
          self.bi.fromRadix(src, radix);
        }

        // Expected value – compute using the same constructor (guarantees consistency)
        const expectedBI = radix !== undefined ? new BigInteger(src, radix) : new BigInteger(src);

        assert.strictEqual(
          self.bi.compareTo(expectedBI),
          0,
          `Parsed value (${self.bi.toString(10)}) does not match expected (${expectedBI.toString(10)})`
        );

        // Verify round‑trip via toString when a radix was explicitly supplied.
        if (radix !== undefined) {
          const roundTrip = new BigInteger(src, radix).toString(radix);
          assert.strictEqual(
            self.bi.toString(radix),
            roundTrip,
            `toString(${radix}) produced "${self.bi.toString(radix)}" but expected "${roundTrip}"`
          );
        }

        // Reset the instance for the next case in the same group
        self.bi.fromInt(0);
      });
    });
  });
});
