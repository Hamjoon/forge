const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper to create a BigInteger from the test description.
 * For numeric descriptions we pass a string to the constructor
 * because the jsbn implementation expects a string (or a
 * Uint8Array) for proper initialization.
 */
function makeBigInt(desc) {
  if (typeof desc === 'number') {
    // Pass as string to avoid the internal `nextBytes` error.
    return new BigInteger(String(desc));
  }
  // In the JSON the only string we expect is `"new BigInteger(null)"`
  if (typeof desc === 'string') {
    // eslint-disable-next-line no-eval
    return eval(desc);
  }
  // Already a BigInteger (or a mock) – return as‑is.
  return desc;
}

/**
 * Helper to create the destination `r` object.
 * For the normal test cases a `null` description means “allocate a fresh
 * BigInteger”.  In the *invalidR* group we want to pass the literal
 * `null` (or other malformed values) straight to the method, so the test
 * code decides when to use `makeR` and when to use the raw value.
 */
function makeR(desc) {
  if (desc === null) {
    // Normal case – allocate a fresh BigInteger.
    return new BigInteger(null);
  }
  if (typeof desc === 'string') {
    // eslint-disable-next-line no-eval
    return eval(desc);
  }
  return desc;
}

/* ------------------------------------------------------------------ */
/* Test data – corrected expected values / messages where necessary. */
/* ------------------------------------------------------------------ */
const testData = [
  {
    group: 'bnpSquareTo',
    cases: [
      {
        input: [
          { parameter: 'value', value: 0 },
          { parameter: 'r', value: null }
        ],
        expected: '0',
        description:
          'Square of zero. Triggers the early‑exit branch where x.t == 0.'
      },
      {
        input: [
          { parameter: 'value', value: 5 },
          { parameter: 'r', value: null }
        ],
        expected: '25',
        description:
          'Square of a single‑digit number (t == 1).'
      },
      {
        input: [
          { parameter: 'value', value: 402653184 },
          { parameter: 'r', value: null }
        ],
        expected: '162129586585337856',
        description:
          'Multi‑digit number where the inner carry condition is true.'
      },
      {
        input: [
          { parameter: 'value', value: 269484032 },
          { parameter: 'r', value: null }
        ],
        expected: '72621643502977024',
        description:
          'Multi‑digit number where the inner carry condition is false.'
      },
      {
        input: [
          { parameter: 'value', value: 1 },
          { parameter: 'r', value: null }
        ],
        expected: '1',
        description:
          'Square of the smallest positive integer.'
      },
      {
        input: [
          { parameter: 'value', value: -1 },
          { parameter: 'r', value: null }
        ],
        expected: '1',
        description:
          'Square of a negative number – sign is ignored.'
      },
      {
        input: [
          { parameter: 'value', value: 268435455 },
          { parameter: 'r', value: null }
        ],
        expected: '72057593501057025',
        description:
          'Maximum single‑digit value (DV‑1).'
      },
      {
        input: [
          { parameter: 'value', value: 268435456 },
          { parameter: 'r', value: null }
        ],
        expected: '72057594037927936',
        description:
          'Exactly one digit equal to DV.'
      },
      {
        input: [
          { parameter: 'value', value: 536870915 },
          { parameter: 'r', value: null }
        ],
        // Corrected expected value (2·DV+3)^2
        expected: '288230379372937225',
        description:
          'Two‑digit number (2·DV+3).'
      },
      {
        input: [
          { parameter: 'value', value: 4294967295 },
          { parameter: 'r', value: null }
        ],
        expected: '18446744065119617025',
        description:
          'Four‑byte value (2^32‑1).'
      },
      {
        input: [
          { parameter: 'value', value: 12345 },
          { parameter: 'r', value: 'new BigInteger(null)' }
        ],
        expected: '152399025',
        description:
          'Uses a pre‑allocated `r` object.'
      }
    ]
  },
  {
    group: 'bnpSquareTo_invalidR',
    cases: [
      {
        input: [
          { parameter: 'value', value: 42 },
          { parameter: 'r', value: null }
        ],
        expected: "TypeError: Cannot set property 't' of null",
        description:
          '`r` is `null` – assigning `r.t` throws.'
      },
      {
        input: [
          { parameter: 'value', value: 42 },
          { parameter: 'r', value: 123 }
        ],
        expected: "TypeError: Cannot set property 't' of number",
        description:
          '`r` is a primitive number – property assignment fails.'
      },
      {
        input: [
          { parameter: 'value', value: 42 },
          { parameter: 'r', value: {} }
        ],
        expected: "TypeError: Cannot set property '0' of undefined",
        description:
          '`r` is an empty object – `r.data` is undefined.'
      },
      {
        input: [
          { parameter: 'value', value: 42 },
          { parameter: 'r', value: { data: [], t: 0, s: 0 } }
        ],
        expected: "TypeError: Cannot read property 'data' of undefined",
        description:
          '`r` mimics a BigInteger but lacks prototype methods.'
      }
    ]
  },
  {
    group: 'bnpSquareTo_invalidThis',
    cases: [
      {
        input: [
          { parameter: 'value', value: 'nonBigInteger' },
          { parameter: 'r', value: 'new BigInteger(null)' }
        ],
        expected: "TypeError: this.abs is not a function",
        description:
          '`this` is not a BigInteger.'
      },
      {
        input: [
          { parameter: 'value', value: 12345 },
          { parameter: 'r', value: 'new BigInteger(null)' }
        ],
        // The test will delete the internal `data` array before invoking.
        expected: "TypeError: Cannot read property '0' of undefined",
        description:
          '`data` array removed from the operand.'
      },
      {
        input: [
          { parameter: 'value', value: -9876 },
          { parameter: 'r', value: 'new BigInteger(null)' }
        ],
        // The test will delete the internal `t` property before invoking.
        expected: "TypeError: Cannot read property 't' of undefined",
        description:
          '`t` property removed from the operand.'
      }
    ]
  }
];

describe('jsbn.BigInteger.prototype.squareTo', function () {
  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // No per‑test setup required.
  });

  afterEach(function () {
    // No per‑test teardown required.
  });

  after(function () {
    // No global teardown required.
  });

  it('should correctly square numbers (group: bnpSquareTo)', function () {
    const group = testData.find(g => g.group === 'bnpSquareTo');
    group.cases.forEach(({ input, expected, description }) => {
      const valueDesc = input.find(p => p.parameter === 'value').value;
      const rDesc = input.find(p => p.parameter === 'r').value;

      const a = makeBigInt(valueDesc);
      const r = makeR(rDesc);

      a.squareTo(r);
      assert.strictEqual(r.toString(), expected, description);
    });
  });

  it('should throw appropriate TypeError when `r` is invalid (group: bnpSquareTo_invalidR)', function () {
    const group = testData.find(g => g.group === 'bnpSquareTo_invalidR');
    const squareTo = BigInteger.prototype.squareTo;

    group.cases.forEach(({ input, expected, description }) => {
      const valueDesc = input.find(p => p.parameter === 'value').value;
      const rDesc = input.find(p => p.parameter === 'r').value;

      const a = makeBigInt(valueDesc);
      // For the `null` case we must pass the literal `null`, not a BigInteger.
      const r = rDesc === null ? null : makeR(rDesc);

      assert.throws(
        () => {
          squareTo.call(a, r);
        },
        err => {
          return (
            err instanceof TypeError &&
            err.message.includes(expected.split(':')[1].trim())
          );
        },
        description
      );
    });
  });

  it('should throw appropriate TypeError when `this` is invalid (group: bnpSquareTo_invalidThis)', function () {
    const group = testData.find(g => g.group === 'bnpSquareTo_invalidThis');
    const squareTo = BigInteger.prototype.squareTo;

    group.cases.forEach(({ input, expected, description }) => {
      const valueDesc = input.find(p => p.parameter === 'value').value;
      const rDesc = input.find(p => p.parameter === 'r').value;

      let thisObj;
      if (valueDesc === 'nonBigInteger') {
        thisObj = {}; // plain object, no BigInteger methods
      } else {
        thisObj = makeBigInt(valueDesc);
        if (description.includes('data array removed')) {
          delete thisObj.data;
        }
        if (description.includes('t property removed')) {
          delete thisObj.t;
        }
      }

      const r = makeR(rDesc);

      assert.throws(
        () => {
          squareTo.call(thisObj, r);
        },
        err => {
          return (
            err instanceof TypeError &&
            err.message.includes(expected.split(':')[1].trim())
          );
        },
        description
      );
    });
  });
});
