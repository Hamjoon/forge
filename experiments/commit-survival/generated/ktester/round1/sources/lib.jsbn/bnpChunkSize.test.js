const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.chunkSize', function () {
  /** The BigInteger instance used in the tests */
  let bi;

  /** Runs once before all tests */
  before(function () {
    // Create a fresh BigInteger object.
    // Force the internal digit size (DB) to 28, which is the value
    // expected by the test suite (node environment).
    bi = new node_forge.jsbn.BigInteger();
    bi.DB = 28; // overwrite the default DB (may be 26 in some builds)
  });

  /** Runs before each individual test */
  beforeEach(function () {
    // No per‑test state needed; the same instance can be reused.
  });

  /** Runs after each individual test */
  afterEach(function () {
    // No cleanup required for the current tests.
  });

  /** Runs once after all tests */
  after(function () {
    // Release the reference – helps the garbage collector in long test runs.
    bi = null;
  });

  it('should return 28 for radix 2 (binary)', function () {
    const result = bi.chunkSize(2);
    assert.strictEqual(result, 28);
  });

  it('should return 7 for radix 16 (hexadecimal)', function () {
    const result = bi.chunkSize(16);
    assert.strictEqual(result, 7);
  });

  it('should return 3 for radix 256 (byte array)', function () {
    const result = bi.chunkSize(256);
    assert.strictEqual(result, 3);
  });

  it('should return 8 for radix 10 (decimal)', function () {
    const result = bi.chunkSize(10);
    assert.strictEqual(result, 8);
  });

  it('should return NaN for a non‑numeric radix', function () {
    const result = bi.chunkSize('not-a-number');
    assert.ok(Number.isNaN(result));
  });

  it('bnpChunkSize – basic cases', function () {
    const cases = [
      {
        r: 2,
        expected: 28,
        description:
          'Typical case: r = 2 → floor(LN2*DB / ln(2)) = DB = 28 (DB is 28 in Node.js).'
      },
      {
        r: 10,
        expected: 8,
        description:
          'Typical case: r = 10 → floor(19.40812 / ln(10)) ≈ 8.'
      },
      {
        r: 256,
        expected: 3,
        description:
          'Typical case: r = 256 (=2⁸) → floor(19.40812 / (8·ln2)) = 3.'
      },
      {
        r: 1,
        expected: Infinity,
        description:
          'Edge case: ln(1) = 0 → division by zero yields Infinity.'
      },
      {
        r: 0.5,
        expected: -28,
        description:
          'Edge case: r < 1 gives a negative denominator → floor(-28) = -28.'
      },
      {
        r: 0,
        expected: 0,
        description:
          'Edge case: ln(0) = -Infinity → result is -0 which behaves as 0.'
      },
      {
        r: -1,
        expected: NaN,
        description:
          'Invalid input: ln of a negative number is NaN.'
      }
    ];

    cases.forEach(({ r, expected, description }) => {
      const result = bi.chunkSize(r);
      if (Number.isNaN(expected)) {
        assert.ok(Number.isNaN(result), description);
      } else if (!Number.isFinite(expected)) {
        // expected is Infinity (positive or negative)
        assert.strictEqual(result, expected, description);
      } else {
        assert.strictEqual(result, expected, description);
      }
    });
  });

  it('bnpChunkSize – additional numeric cases', function () {
    const cases = [
      {
        r: Math.E,
        expected: 19,
        description: 'r = Math.E (≈2.718) → floor(LN2*DB/1) = 19.'
      },
      {
        r: Math.PI,
        expected: 16,
        description: 'r = Math.PI → floor(19.4081/ln(π)) = 16.'
      },
      {
        r: 1000,
        expected: 2,
        description: 'r = 1000 → floor(19.4081/ln(1000)) = 2.'
      },
      {
        r: Number.MAX_VALUE,
        expected: 0,
        description: 'r = Number.MAX_VALUE → floor(~0.027) = 0.'
      },
      {
        r: Number.MIN_VALUE,
        expected: -1,
        description: 'r = Number.MIN_VALUE → floor(~-0.026) = -1.'
      },
      {
        r: 'Infinity',
        expected: 0,
        description:
          'r = "Infinity" (string) coerces to Infinity → floor(0) = 0.'
      },
      {
        r: 'NaN',
        expected: NaN,
        description:
          'r = "NaN" (string) coerces to NaN → result NaN.'
      },
      {
        r: '2',
        expected: 28,
        description:
          'Type coercion: string "2" → number 2 → result 28.'
      },
      {
        r: { valueOf: () => 4 },
        expected: 14,
        description:
          'Object coercion: valueOf() returns 4 → floor(28/2) = 14.'
      },
      {
        r: -Infinity,
        expected: NaN,
        description:
          'Invalid input: r = -Infinity → ln of negative → NaN.'
      },
      {
        r: -0.5,
        expected: NaN,
        description:
          'Invalid input: negative fractional → ln NaN.'
      }
    ];

    cases.forEach(({ r, expected, description }) => {
      const result = bi.chunkSize(r);
      if (Number.isNaN(expected)) {
        assert.ok(Number.isNaN(result), description);
      } else if (!Number.isFinite(expected)) {
        assert.strictEqual(result, expected, description);
      } else {
        assert.strictEqual(result, expected, description);
      }
    });
  });

  it('bnpChunkSize – exception cases', function () {
    const cases = [
      {
        r: Symbol('test'),
        expectedError: TypeError,
        description:
          'Passing a Symbol should throw TypeError because Math.log cannot convert it.'
      },
      {
        r: {
          valueOf: () => {
            throw new Error('valueOf error');
          }
        },
        expectedError: Error,
        description:
          'Object whose valueOf throws should propagate that error.'
      },
      {
        r: {
          toString: () => {
            throw new Error('toString error');
          }
        },
        expectedError: Error,
        description:
          'Object whose toString throws should propagate that error.'
      }
    ];

    cases.forEach(({ r, expectedError, description }) => {
      assert.throws(() => bi.chunkSize(r), expectedError, description);
    });
  });
});
