const assert = require('assert');
const node_forge = require('node-forge');

/* -------------------------------------------------------------------------- */
/* Helper reducer classes                                                     */
/* -------------------------------------------------------------------------- */
class NoopReducer {
  // Return a clone of the operand
  convert(x) {
    return x.clone();
  }
  // Revert is a no‑op; just return a clone of the result
  revert(x) {
    return x.clone();
  }
  // Square x into r
  sqrTo(x, r) {
    x.squareTo(r);
  }
  // Multiply x and y into r
  mulTo(x, y, r) {
    x.multiplyTo(y, r);
  }
}

class ModReducer {
  /**
   * @param {BigInteger} modulus
   */
  constructor(modulus) {
    this.m = modulus;
  }
  convert(x) {
    // Reduce the incoming value modulo m
    return x.mod(this.m);
  }
  revert(x) {
    // For modular exponentiation the revert step is a no‑op
    return x;
  }
  sqrTo(x, r) {
    x.squareTo(r);
    // r = r mod m  (copy the reduced value back into r)
    const tmp = r.mod(this.m);
    tmp.copyTo(r);
  }
  mulTo(x, y, r) {
    x.multiplyTo(y, r);
    const tmp = r.mod(this.m);
    tmp.copyTo(r);
  }
}

/* -------------------------------------------------------------------------- */
/* Utility to parse literal strings into BigInteger objects                    */
/* -------------------------------------------------------------------------- */
function parseBigInteger(str) {
  if (str === 'BigInteger.ONE') return node_forge.jsbn.BigInteger.ONE;
  const m = str.match(/^BigInteger\((-?\d+)\)$/);
  if (!m) throw new Error(`Unable to parse BigInteger literal: ${str}`);
  return new node_forge.jsbn.BigInteger(m[1]);
}

/* -------------------------------------------------------------------------- */
/* Test data                                                                  */
/* -------------------------------------------------------------------------- */
const testGroups = [
  {
    "group": "bnpExp – exponent out of allowed range (returns ONE)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(12345)" },
          { "parameter": "exponent", "value": 0 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger.ONE",
        "description": "Exponent is less than 1; bnpExp should immediately return ONE regardless of the base."
      },
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(9876)" },
          { "parameter": "exponent", "value": 4294967296 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger.ONE",
        "description": "Exponent exceeds 0xffffffff; bnpExp should immediately return ONE."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 1 (no loop executed)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(7)" },
          { "parameter": "exponent", "value": 1 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(7)",
        "description": "When exponent is 1 the while‑loop never runs; the result must be the base itself."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 2 (binary 10) – only the else‑branch (swap) is taken",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(4)" },
          { "parameter": "exponent", "value": 2 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(16)",
        "description": "Exponent 2 has a single loop iteration where the tested bit is 0, so the else‑branch (swap) is executed. Result must be 4² = 16."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 3 (binary 11) – only the mulTo‑branch is taken",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(5)" },
          { "parameter": "exponent", "value": 3 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(125)",
        "description": "Exponent 3 has a single loop iteration where the tested bit is 1, so the mulTo‑branch is executed. Result must be 5³ = 125."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 5 (binary 101) – both else‑branch and mulTo‑branch are exercised",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(2)" },
          { "parameter": "exponent", "value": 5 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(32)",
        "description": "First loop iteration (i=1) sees a 0‑bit → else‑branch (swap). Second iteration (i=0) sees a 1‑bit → mulTo‑branch. Final result must be 2⁵ = 32."
      }
    ]
  },
  {
    "group": "bnModPowInt – Classic reduction (e < 256 or modulus even)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(5)" },
          { "parameter": "exponent", "value": 3 },
          { "parameter": "modulus", "value": "BigInteger(8)" }
        ],
        "expected": "BigInteger(5)",
        "description": "Classic reduction is chosen because the modulus (8) is even. 5³ mod 8 = 125 mod 8 = 5."
      }
    ]
  },
  {
    "group": "bnModPowInt – Montgomery reduction (e ≥ 256 and modulus odd)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(4)" },
          { "parameter": "exponent", "value": 300 },
          { "parameter": "modulus", "value": "BigInteger(11)" }
        ],
        "expected": "BigInteger(1)",
        "description": "Montgomery reduction is used because exponent ≥ 256 and modulus (11) is odd. 4³⁰⁰ mod 11 = 1 (since φ(11)=10 and 300 ≡ 0 (mod 10))."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 4 (binary 100) – mulTo then else‑branch",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(3)" },
          { "parameter": "exponent", "value": 4 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(81)",
        "description": "4 (100₂) causes a mulTo on the first loop (bit 2 = 1) then two else‑branch swaps (bits 1 and 0 = 0). Result must be 3⁴ = 81."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 6 (binary 110) – multiple mulTo branches",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(2)" },
          { "parameter": "exponent", "value": 6 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(64)",
        "description": "6 (110₂) iterates three times: mulTo (bit 2), mulTo (bit 1), else‑branch swap (bit 0). Result must be 2⁶ = 64."
      }
    ]
  },
  {
    "group": "bnpExp – exponent = 15 (binary 1111) – all mulTo branches",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(2)" },
          { "parameter": "exponent", "value": 15 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(32768)",
        "description": "15 (1111₂) has a set bit on every loop iteration, so the mulTo‑branch is taken each time. 2¹⁵ = 32768."
      }
    ]
  },
  {
    "group": "bnpExp – large exponent with Montgomery reduction (modular exponentiation)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(2)" },
          { "parameter": "exponent", "value": 4294967295 },
          { "parameter": "reduction", "value": "Montgomery(5)" }
        ],
        "expected": "BigInteger(3)",
        "description": "Using Montgomery reduction with modulus 5, compute 2^0xffffffff mod 5. Since φ(5)=4, 0xffffffff ≡ 3 (mod 4), so 2³ ≡ 8 ≡ 3 (mod 5)."
      }
    ]
  },
  {
    "group": "bnpExp – base zero (any positive exponent)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(0)" },
          { "parameter": "exponent", "value": 5 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(0)",
        "description": "0 raised to any positive exponent must stay 0."
      }
    ]
  },
  {
    "group": "bnpExp – negative base with even exponent",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(-3)" },
          { "parameter": "exponent", "value": 4 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger(81)",
        "description": "(-3)⁴ = 81; verifies that sign handling works through the exponentiation loop."
      }
    ]
  },
  {
    "group": "bnpExp – exponent negative (returns ONE)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "BigInteger(9)" },
          { "parameter": "exponent", "value": -7 },
          { "parameter": "reduction", "value": "NullExp" }
        ],
        "expected": "BigInteger.ONE",
        "description": "Any exponent < 1 (including negative) causes bnpExp to return ONE immediately."
      }
    ]
  }
];

/* -------------------------------------------------------------------------- */
/* Test suite                                                                  */
/* -------------------------------------------------------------------------- */
describe('jsbn.BigInteger.prototype.exp / modPowInt', function () {
  // Dynamically generate a test for each case in the data set
  testGroups.forEach(group => {
    describe(group.group, function () {
      group.cases.forEach(testCase => {
        it(testCase.description, function () {
          let base, exponent, reducer = null, modulus = null;

          // --------------------------------------------------------------------
          // Parse the input parameters
          // --------------------------------------------------------------------
          testCase.input.forEach(param => {
            switch (param.parameter) {
              case 'base':
                base = parseBigInteger(param.value);
                break;
              case 'exponent':
                exponent = param.value;
                break;
              case 'reduction':
                if (param.value === 'NullExp') {
                  reducer = new NoopReducer();
                } else {
                  // Expected format: Montgomery(<number>)
                  const m = param.value.match(/^Montgomery\((\d+)\)$/);
                  if (!m) throw new Error(`Unsupported reduction spec: ${param.value}`);
                  const modVal = new node_forge.jsbn.BigInteger(m[1]);
                  reducer = new ModReducer(modVal);
                }
                break;
              case 'modulus':
                modulus = parseBigInteger(param.value);
                break;
              default:
                throw new Error(`Unexpected parameter: ${param.parameter}`);
            }
          });

          // --------------------------------------------------------------------
          // Compute the result using the appropriate method
          // --------------------------------------------------------------------
          let result;
          if (reducer) {
            // bnpExp path (explicit reducer)
            result = base.exp(exponent, reducer);
          } else if (modulus) {
            // bnModPowInt path (no explicit reducer)
            result = base.modPowInt(exponent, modulus);
          } else {
            throw new Error('Test case does not specify a reducer nor a modulus.');
          }

          // --------------------------------------------------------------------
          // Parse expected value and assert equality
          // --------------------------------------------------------------------
          const expected = parseBigInteger(testCase.expected);
          assert.strictEqual(
            result.compareTo(expected),
            0,
            `Result ${result.toString(10)} does not match expected ${expected.toString(10)}`
          );
        });
      });
    });
  });

  /* ------------------------------------------------------------------------
   * Additional explicit sanity checks (kept from the original file)
   * ------------------------------------------------------------------------ */
  it('should compute 2^5 = 32', function () {
    const base = new node_forge.jsbn.BigInteger('2');
    const result = base.exp(5, new NoopReducer());
    assert.strictEqual(result.toString(10), '32');
  });

  it('should compute (-3)^3 = -27', function () {
    const base = new node_forge.jsbn.BigInteger('-3');
    const result = base.exp(3, new NoopReducer());
    assert.strictEqual(result.toString(10), '-27');
  });

  it('should return ONE for exponent 0 (e < 1)', function () {
    const base = new node_forge.jsbn.BigInteger('12345');
    const result = base.exp(0, new NoopReducer());
    assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ONE), 0);
  });

  it('should return ONE for exponent > 0xffffffff', function () {
    const base = new node_forge.jsbn.BigInteger('7');
    const largeExp = 0x100000000; // 2^32, just above the limit
    const result = base.exp(largeExp, new NoopReducer());
    assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ONE), 0);
  });
});
