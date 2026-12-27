const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.andNot', function () {
  // Variables that will be used in the individual test cases
  let a, b, result;

  // Runs once before the entire suite
  before(function () {
    // No global setup required at the moment
  });

  // Runs before each test case – create fresh BigInteger instances
  beforeEach(function () {
    // Example values; they can be changed in the actual tests
    a = new node_forge.jsbn.BigInteger('f0f0', 16); // 0b1111000011110000
    b = new node_forge.jsbn.BigInteger('0ff0', 16); // 0b0000111111110000
    result = null;
  });

  // Runs after each test case – clean up references
  afterEach(function () {
    a = b = result = null;
  });

  // Runs once after the entire suite
  after(function () {
    // No global teardown required at the moment
  });

    it('should return the correct result for a variety of inputs', function () {
        const cases = [
          {
            "input": [
              { "parameter": "x", "value": "0" },
              { "parameter": "a", "value": "12345" }
            ],
            "expected": "0",
            "description": "Zero AND NOT any positive number should yield zero."
          },
          {
            "input": [
              { "parameter": "x", "value": "12345" },
              { "parameter": "a", "value": "0" }
            ],
            "expected": "12345",
            "description": "Any positive number AND NOT zero should return the original number."
          },
          {
            "input": [
              { "parameter": "x", "value": "6" },
              { "parameter": "a", "value": "3" }
            ],
            "expected": "4",
            "description": "Simple positive case: 6 (110₂) & ~3 (…100₂) = 4 (100₂)."
          },
          {
            "input": [
              { "parameter": "x", "value": "-5" },
              { "parameter": "a", "value": "3" }
            ],
            "expected": "-8",
            "description": "Negative x AND NOT positive a: -5 & ~3 = -5 & -4 = -8."
          },
          {
            "input": [
              { "parameter": "x", "value": "5" },
              { "parameter": "a", "value": "-3" }
            ],
            "expected": "0",
            "description": "Positive x AND NOT negative a: 5 & ~(-3) = 5 & 2 = 0."
          },
          {
            "input": [
              { "parameter": "x", "value": "-5" },
              { "parameter": "a", "value": "-3" }
            ],
            "expected": "2",
            "description": "Both operands negative: -5 & ~(-3) = -5 & 2 = 2."
          },
          {
            "input": [
              { "parameter": "x", "value": "-1" },
              { "parameter": "a", "value": "0" }
            ],
            "expected": "-1",
            "description": "All‑bits‑set value AND NOT zero should stay -1."
          },
          {
            "input": [
              { "parameter": "x", "value": "-1" },
              { "parameter": "a", "value": "-1" }
            ],
            "expected": "0",
            "description": "-1 AND NOT -1 yields zero because ~(-1) = 0."
          },
          {
            "input": [
              { "parameter": "x", "value": "300000000" },
              { "parameter": "a", "value": "100000000" }
            ],
            "expected": "268435968",
            "description": "Large numbers crossing internal digit boundary (dbits=28)."
          }
        ];
    
        cases.forEach(({ input, expected, description }) => {
          const xVal = input.find(p => p.parameter === 'x').value;
          const aVal = input.find(p => p.parameter === 'a').value;
    
          const x = new node_forge.jsbn.BigInteger(xVal, 10);
          const a = new node_forge.jsbn.BigInteger(aVal, 10);
    
          const res = x.andNot(a);
          assert.strictEqual(
            res.toString(10),
            expected,
            `Failed: ${description} (x=${xVal}, a=${aVal})`
          );
        });
      });

    it('should throw TypeError when called with invalid arguments', function () {
        const cases = [
          {
            "input": [
              { "parameter": "x", "value": "new BigInteger(\"123\")" },
              { "parameter": "a", "value": "null" }
            ],
            "expected": "TypeError",
            "description": "Argument `a` is `null`; `bitwiseTo` tries to read `a.t` and throws a TypeError."
          },
          {
            "input": [
              { "parameter": "x", "value": "new BigInteger(\"123\")" },
              { "parameter": "a", "value": "undefined" }
            ],
            "expected": "TypeError",
            "description": "`a` is `undefined`; accessing `a.t` inside `bitwiseTo` results in a TypeError."
          },
          {
            "input": [
              { "parameter": "x", "value": "new BigInteger(\"123\")" },
              { "parameter": "a", "value": "5" }
            ],
            "expected": "TypeError",
            "description": "`a` is a primitive number; `bitwiseTo` expects a BigInteger and fails when reading `a.t`."
          },
          {
            "input": [
              { "parameter": "x", "value": "new BigInteger(\"123\")" },
              { "parameter": "a", "value": "\"notABigInt\"" }
            ],
            "expected": "TypeError",
            "description": "`a` is a string; the method attempts to access `a.t` and throws a TypeError."
          },
          {
            "input": [
              { "parameter": "x", "value": "null" },
              { "parameter": "a", "value": "new BigInteger(\"123\")" }
            ],
            "expected": "TypeError",
            "description": "`this` is `null`; calling `bnAndNot` with a non‑object `this` causes a TypeError."
          },
          {
            "input": [
              { "parameter": "x", "value": "undefined" },
              { "parameter": "a", "value": "new BigInteger(\"123\")" }
            ],
            "expected": "TypeError",
            "description": "`this` is `undefined`; the internal call to `this.bitwiseTo` throws a TypeError."
          },
          {
            "input": [
              { "parameter": "x", "value": "new BigInteger(null)" },
              { "parameter": "a", "value": "new BigInteger(\"123\")" }
            ],
            "expected": "TypeError",
            "description": "`x` is a malformed BigInteger (constructed with `null`), missing internal fields like `t`; `bitwiseTo` throws a TypeError."
          },
          {
            "input": [
              { "parameter": "x", "value": "new BigInteger(\"123\")" },
              { "parameter": "a", "value": "new BigInteger(null)" }
            ],
            "expected": "TypeError",
            "description": "`a` is a malformed BigInteger (constructed with `null`); accessing `a.t` inside `bitwiseTo` raises a TypeError."
          }
        ];
    
        cases.forEach(({ input, expected, description }) => {
          const xSpec = input.find(p => p.parameter === 'x').value;
          const aSpec = input.find(p => p.parameter === 'a').value;
    
          const x = createOperand(xSpec);
          const a = createOperand(aSpec);
    
          assert.throws(
            () => {
              // Use `call` so the method is invoked even when `x` is null/undefined.
              node_forge.jsbn.BigInteger.prototype.andNot.call(x, a);
            },
            TypeError,
            `Failed: ${description}`
          );
        });
      });
});
