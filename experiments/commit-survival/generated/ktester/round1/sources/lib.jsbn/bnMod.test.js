const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/* -------------------------------------------------------------------------- */
/* Helper to create a BigInteger from a primitive number without invoking the
   rng‑dependent `fromNumber` path. We use the string constructor instead.      */
/* -------------------------------------------------------------------------- */
function bigIntFromNumber(num) {
  return new BigInteger(num.toString());
}

/* -------------------------------------------------------------------------- */
/* Test matrix – describes a variety of edge‑cases for `BigInteger.mod`.      */
/* -------------------------------------------------------------------------- */
const testMatrix = [
  {
    group: "bnMod – positive dividend (no sign‑adjustment)",
    cases: [
      {
        input: [
          { parameter: "this", value: 10 },
          { parameter: "a", value: 3 }
        ],
        expected: 1,
        description:
          "Positive dividend, divisor positive. `this.s >= 0` so the `if` condition is false. Expected remainder is 10 % 3 = 1."
      }
    ]
  },
  {
    group: "bnMod – negative dividend, zero remainder (no sign‑adjustment)",
    cases: [
      {
        input: [
          { parameter: "this", value: -9 },
          { parameter: "a", value: 3 }
        ],
        expected: 0,
        description:
          "Negative dividend exactly divisible by divisor. After `abs().divRemTo` the remainder `r` is 0, therefore `r.compareTo(BigInteger.ZERO) > 0` is false and the `if` block is skipped. Result should be 0."
      }
    ]
  },
  {
    group: "bnMod – negative dividend, positive remainder (sign‑adjustment executed)",
    cases: [
      {
        input: [
          { parameter: "this", value: -10 },
          { parameter: "a", value: 3 }
        ],
        expected: 2,
        description:
          "Negative dividend with non‑zero remainder. `this.s < 0` is true and `r.compareTo(BigInteger.ZERO) > 0` is also true, so the `if` block runs: `a.subTo(r, r)` yields `3 - (10 % 3) = 2`. Expected result is 2."
      }
    ]
  },
  {
    group: "bnMod – negative divisor (edge case, no sign‑adjustment)",
    cases: [
      {
        input: [
          { parameter: "this", value: 7 },
          { parameter: "a", value: -3 }
        ],
        expected: 1,
        description:
          "Divisor is negative. `divRemTo` internally uses `a.abs()`, so the remainder is computed as 7 % 3 = 1. `this.s >= 0`, therefore the `if` block is not executed. Result should be 1."
      }
    ]
  },
  {
    group: "bnMod – divisor zero (guarded path)",
    cases: [
      {
        input: [
          { parameter: "this", value: 5 },
          { parameter: "a", value: 0 }
        ],
        expected: 0,
        description:
          "Divisor is zero. Inside `divRemTo` the early return leaves `r` as a newly allocated zero BigInteger. No sign‑adjustment occurs. Expected remainder is 0."
      }
    ]
  },
  {
    group: "bnMod – divisor null (throws TypeError)",
    cases: [
      {
        input: [
          { parameter: "this", value: 10 },
          { parameter: "a", value: null }
        ],
        expected: "TypeError",
        description:
          "The divisor is `null`. Inside `bnMod` the call `a.abs()` (performed by `divRemTo`) tries to invoke `abs` on `null`, causing a TypeError."
      }
    ]
  },
  {
    group: "bnMod – divisor undefined (throws TypeError)",
    cases: [
      {
        input: [
          { parameter: "this", value: 10 },
          { parameter: "a", value: undefined }
        ],
        expected: "TypeError",
        description:
          "The divisor is `undefined`. When `divRemTo` attempts `a.abs()`, a TypeError is thrown because the value has no `abs` method."
      }
    ]
  },
  {
    group: "bnMod – divisor non‑BigInteger (number) (throws TypeError)",
    cases: [
      {
        input: [
          { parameter: "this", value: 10 },
          { parameter: "a", value: 5 } // plain number, not a BigInteger
        ],
        expected: "TypeError",
        description:
          "A plain JavaScript number is supplied as the divisor. `divRemTo` expects a `BigInteger` and calls `a.abs()`, which does not exist on a number, resulting in a TypeError."
      }
    ]
  },
  {
    group: "bnMod – divisor non‑BigInteger (string) (throws TypeError)",
    cases: [
      {
        input: [
          { parameter: "this", value: 10 },
          { parameter: "a", value: "3" } // string, not a BigInteger
        ],
        expected: "TypeError",
        description:
          "A string is passed as the divisor. The method `a.abs()` is not defined for strings, so `divRemTo` throws a TypeError."
      }
    ]
  },
  {
    group: "bnMod – this not a BigInteger (null) (throws TypeError)",
    cases: [
      {
        input: [
          { parameter: "this", value: null },
          { parameter: "a", value: 3 }
        ],
        expected: "TypeError",
        description:
          "`bnMod` is invoked with `this` being `null`. The first operation `this.abs()` attempts to call `abs` on `null`, causing a TypeError."
      }
    ]
  },
  {
    group: "bnMod – this not a BigInteger (number) (throws TypeError)",
    cases: [
      {
        input: [
          { parameter: "this", value: 7 },
          { parameter: "a", value: 3 }
        ],
        expected: "TypeError",
        description:
          "The method is called with a primitive number as `this` (e.g., `bnMod.call(7, BigInteger.ONE)`). Since primitives lack the `abs` method, a TypeError is thrown."
      }
    ]
  }
];

describe('jsbn.BigInteger.prototype.mod', function () {
  // No global setup needed for this suite
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should return correct remainder for positive dividend and modulus', function () {
    const a = bigIntFromNumber(12345);
    const m = bigIntFromNumber(100);
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '45');
  });

  it('should return zero when dividend is an exact multiple of modulus', function () {
    const a = bigIntFromNumber(200);
    const m = bigIntFromNumber(100);
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '0');
  });

  it('should return dividend when modulus is larger than dividend', function () {
    const a = bigIntFromNumber(5);
    const m = bigIntFromNumber(10);
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '5');
  });

  it('should handle negative dividend according to jsbn semantics', function () {
    // -12345 mod 100 => 55 (because 100 - (12345 % 100) = 55)
    const a = new BigInteger('-12345');
    const m = bigIntFromNumber(100);
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '55');
  });

  it('should not mutate the original dividend or modulus objects', function () {
    const a = bigIntFromNumber(12345);
    const m = bigIntFromNumber(100);
    const aCopy = a.clone();
    const mCopy = m.clone();

    const r = a.mod(m);

    // Ensure original objects are unchanged
    assert.strictEqual(a.compareTo(aCopy), 0, 'dividend mutated');
    assert.strictEqual(m.compareTo(mCopy), 0, 'modulus mutated');
    // Result should be correct
    assert.strictEqual(r.toString(), '45');
  });

  it('should return zero when modulus is zero (edge case)', function () {
    const a = bigIntFromNumber(123);
    const m = bigIntFromNumber(0);
    const r = a.mod(m);
    // According to implementation, division by zero yields a zero remainder
    assert.strictEqual(r.toString(), '0');
  });

  // Dynamically generated tests based on the matrix above
  testMatrix.forEach(group => {
    it(group.group, function () {
      group.cases.forEach(test => {
        const thisSpec = test.input.find(p => p.parameter === 'this');
        const aSpec    = test.input.find(p => p.parameter === 'a');

        // Build the `this` object – only convert numbers when we expect a successful call.
        const thisObj = (typeof thisSpec.value === 'number' && test.expected !== 'TypeError')
          ? bigIntFromNumber(thisSpec.value)
          : thisSpec.value;

        // Build the divisor – convert numbers only for successful cases.
        const aObj = (typeof aSpec.value === 'number' && test.expected !== 'TypeError')
          ? bigIntFromNumber(aSpec.value)
          : aSpec.value;

        const invoke = () => {
          if (thisObj && typeof thisObj.mod === 'function') {
            // Normal method call
            return thisObj.mod(aObj);
          } else {
            // Force call on prototype with supplied `this`
            return BigInteger.prototype.mod.call(thisObj, aObj);
          }
        };

        if (test.expected === 'TypeError') {
          assert.throws(invoke, TypeError, `Expected TypeError for case: ${test.description}`);
        } else {
          const result = invoke();
          assert.strictEqual(
            result.toString(),
            String(test.expected),
            `Incorrect remainder for case: ${test.description}`
          );
        }
      });
    });
  });
});
