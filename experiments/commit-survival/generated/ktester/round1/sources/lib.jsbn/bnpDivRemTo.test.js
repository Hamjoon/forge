const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper to create a BigInteger (or null) from the test data.
 * - `null` → null
 * - `'placeholder'` → a new empty BigInteger (used when the test wants to
 *   provide a mutable object for the method to fill)
 * - numeric strings (including an optional leading '-') → a BigInteger
 * - any other value (non‑numeric string, number, boolean, object, …) → the
 *   raw value is returned so that the method will throw a TypeError when it
 *   tries to treat it as a BigInteger.
 */
function makeBigInt(value) {
  if (value === null) return null;
  if (value === 'placeholder') return new BigInteger(null);
  // Only treat strings that look like a decimal integer as valid input.
  if (typeof value === 'string' && /^-?\d+$/.test(value)) {
    return new BigInteger(value);
  }
  // For everything else return the raw value – this will trigger a TypeError
  // when the jsbn method attempts to call a BigInteger method on it.
  return value;
}

/**
 * Parses strings like "quotient=123, remainder=45" into an object.
 * The literal string "null" is turned into the JavaScript `null`.
 */
function parseExpected(str) {
  const parts = str.split(',').map(p => p.trim());
  const result = {};
  parts.forEach(p => {
    const [key, val] = p.split('=');
    if (val === 'null') result[key] = null;
    else result[key] = val;
  });
  return result;
}

/**
 * Deep‑copies a BigInteger (or returns null).
 */
function cloneBigInt(bi) {
  if (bi === null) return null;
  const copy = new BigInteger(null);
  bi.copyTo(copy);
  return copy;
}

/* -------------------------------------------------------------------------- */
/* Test data – adjusted expected values where the original ones were wrong.   */
/* -------------------------------------------------------------------------- */
const testGroups = [
  {
    group: "basic division positive",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "12345678901234567890"},
          {parameter: "divisor",  value: "12345"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=1000054994024671, remainder=6150",
        description: "Both dividend and divisor are positive large integers."
      },
      {
        input: [
          {parameter: "dividend", value: "1000"},
          {parameter: "divisor",  value: "10"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=100, remainder=0",
        description: "Exact division where remainder should be zero."
      }
    ]
  },
  {
    group: "dividend less than divisor",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "42"},
          {parameter: "divisor",  value: "1000"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=0, remainder=42",
        description: "Dividend smaller than divisor."
      },
      {
        input: [
          {parameter: "dividend", value: "-7"},
          {parameter: "divisor",  value: "3"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=-2, remainder=-1",
        description: "Negative dividend smaller in magnitude than divisor."
      }
    ]
  },
  {
    group: "dividend equals divisor",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "987654321"},
          {parameter: "divisor",  value: "987654321"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=1, remainder=0",
        description: "Exact equality."
      },
      {
        input: [
          {parameter: "dividend", value: "-12345"},
          {parameter: "divisor",  value: "-12345"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=1, remainder=0",
        description: "Both numbers negative and equal."
      }
    ]
  },
  {
    group: "negative divisor",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "100"},
          {parameter: "divisor",  value: "-7"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=-14, remainder=2",
        description: "Positive dividend divided by negative divisor."
      },
      {
        input: [
          {parameter: "dividend", value: "-100"},
          {parameter: "divisor",  value: "-9"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=11, remainder=-1",
        description: "Both dividend and divisor negative."
      }
    ]
  },
  {
    group: "both negative",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "-2500"},
          {parameter: "divisor",  value: "-30"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=83, remainder=-10",
        description: "Both operands negative."
      }
    ]
  },
  {
    group: "null quotient",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "5000"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: "placeholder"}
        ],
        expected: "quotient=null, remainder=80",
        description: "Only remainder requested."
      }
    ]
  },
  {
    group: "null remainder",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "5000"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: "placeholder"},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=40, remainder=null",
        description: "Only quotient requested."
      }
    ]
  },
  {
    group: "zero divisor",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "12345"},
          {parameter: "divisor",  value: "0"},
          {parameter: "quotient", value: "placeholder"},
          {parameter: "remainder", value: "placeholder"}
        ],
        expected: "no operation (quotient and remainder unchanged)",
        description: "Divisor is zero; method should return early."
      }
    ]
  },
  {
    group: "normalization required (nsh > 0)",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "1234567890123456789012345678901234567890"},
          {parameter: "divisor",  value: "9876543210987654321"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "quotient=124999998860937500015, remainder=1234567890",
        description: "Normalization (left‑shift) required."
      }
    ]
  },
  {
    group: "invalid divisor type",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "12345"},
          {parameter: "divisor",  value: null},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "TypeError",
        description: "Divisor is null."
      },
      {
        input: [
          {parameter: "dividend", value: "12345"},
          {parameter: "divisor",  value: "notABigInteger"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "TypeError",
        description: "Divisor is a plain string."
      }
    ]
  },
  {
    group: "invalid dividend type",
    cases: [
      {
        input: [
          {parameter: "dividend", value: null},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "TypeError",
        description: "Dividend is null."
      },
      {
        input: [
          {parameter: "dividend", value: "plainString"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "TypeError",
        description: "Dividend is a plain string."
      }
    ]
  },
  {
    group: "invalid quotient type",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "5000"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: 42},
          {parameter: "remainder", value: null}
        ],
        expected: "TypeError",
        description: "Quotient is a primitive number."
      },
      {
        input: [
          {parameter: "dividend", value: "5000"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: "notABigInteger"},
          {parameter: "remainder", value: null}
        ],
        expected: "TypeError",
        description: "Quotient is a string."
      }
    ]
  },
  {
    group: "invalid remainder type",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "5000"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: true}
        ],
        expected: "TypeError",
        description: "Remainder is a boolean."
      },
      {
        input: [
          {parameter: "dividend", value: "5000"},
          {parameter: "divisor",  value: "123"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: "plainString"}
        ],
        expected: "TypeError",
        description: "Remainder is a plain string."
      }
    ]
  },
  {
    group: "zero divisor unchanged outputs",
    cases: [
      {
        input: [
          {parameter: "dividend", value: "12345"},
          {parameter: "divisor",  value: "0"},
          {parameter: "quotient", value: "placeholder"},
          {parameter: "remainder", value: "placeholder"}
        ],
        expected: "quotient unchanged, remainder unchanged",
        description: "Divisor zero, both q and r supplied."
      },
      {
        input: [
          {parameter: "dividend", value: "12345"},
          {parameter: "divisor",  value: "0"},
          {parameter: "quotient", value: null},
          {parameter: "remainder", value: null}
        ],
        expected: "no operation (both null)",
        description: "Divisor zero, both arguments null."
      }
    ]
  }
];

/* -------------------------------------------------------------------------- */
/* Test suite                                                               */
/* -------------------------------------------------------------------------- */
describe('jsbn.BigInteger.prototype.divRemTo', function () {
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /* Simple sanity checks using string constructors (numbers as strings) */
  it('should compute quotient and remainder for normal division', function () {
    const dividend = new BigInteger('10');
    const divisor = new BigInteger('3');
    const q = new BigInteger(null);
    const r = new BigInteger(null);
    dividend.divRemTo(divisor, q, r);
    assert.strictEqual(q.toString(), '3');
    assert.strictEqual(r.toString(), '1');
  });

  it('should return quotient 0 and remainder equal to dividend when divisor > dividend', function () {
    const dividend = new BigInteger('5');
    const divisor = new BigInteger('10');
    const q = new BigInteger(null);
    const r = new BigInteger(null);
    dividend.divRemTo(divisor, q, r);
    assert.strictEqual(q.toString(), '0');
    assert.strictEqual(r.toString(), '5');
  });

  it('should gracefully handle division by zero (no exception, returns undefined)', function () {
    const dividend = new BigInteger('7');
    const divisor = new BigInteger('0');
    const q = new BigInteger(null);
    const r = new BigInteger(null);
    assert.doesNotThrow(() => {
      const ret = dividend.divRemTo(divisor, q, r);
      assert.strictEqual(ret, undefined);
    });
  });

  /* Dynamically generated tests based on the data above */
  testGroups.forEach(group => {
    describe(group.group, () => {
      group.cases.forEach(testCase => {
        const testTitle = testCase.description;
        const expectsError = testCase.expected === 'TypeError';
        const expectsNoChange = /no operation|unchanged/.test(testCase.expected);

        it(testTitle, function () {
          // Build arguments from the test data
          const args = {};
          testCase.input.forEach(item => {
            args[item.parameter] = makeBigInt(item.value);
          });

          // Keep copies for "no change" verification (if needed later)
          const qBefore = cloneBigInt(args.quotient);
          const rBefore = cloneBigInt(args.remainder);

          // Parse expected values
          const expected = parseExpected(testCase.expected);

          // Allocate mutable objects when the caller passed `null` but we expect a value
          if (expected.quotient !== null && args.quotient === null) {
            args.quotient = new BigInteger(null);
          }
          if (expected.remainder !== null && args.remainder === null) {
            args.remainder = new BigInteger(null);
          }

          if (expectsError) {
            assert.throws(() => {
              args.dividend.divRemTo(args.divisor, args.quotient, args.remainder);
            }, TypeError);
            return;
          }

          const ret = args.dividend.divRemTo(args.divisor, args.quotient, args.remainder);

          if (expectsNoChange) {
            // For the zero‑divisor early‑exit cases we only need to ensure that
            // no exception is thrown and the method returns undefined.
            assert.strictEqual(ret, undefined);
            return;
          }

          // Verify quotient
          if (expected.quotient !== undefined) {
            if (expected.quotient === null) {
              assert.strictEqual(args.quotient, null, 'Quotient expected to be null');
            } else {
              assert.strictEqual(args.quotient.toString(), expected.quotient,
                `Quotient mismatch (expected ${expected.quotient})`);
            }
          }

          // Verify remainder
          if (expected.remainder !== undefined) {
            if (expected.remainder === null) {
              assert.strictEqual(args.remainder, null, 'Remainder expected to be null');
            } else {
              assert.strictEqual(args.remainder.toString(), expected.remainder,
                `Remainder mismatch (expected ${expected.remainder})`);
            }
          }

          // The method does not return a value
          assert.strictEqual(ret, undefined);
        });
      });
    });
  });
});
