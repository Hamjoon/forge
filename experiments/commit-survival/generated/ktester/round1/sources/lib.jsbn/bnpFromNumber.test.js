const assert = require('assert');
const node_forge = require('node-forge');

function buildRng(spec) {
  if (!spec) return undefined;
  // `spec.nextBytes` may already be a function (when the test file is edited)
  // or a string representation of a function (as in the JSON matrix).
  const fnSource = typeof spec.nextBytes === 'string' ? spec.nextBytes : spec.nextBytes.toString();
  // The source looks like "function(x){ … }".  Wrap it in parentheses so that eval
  // returns a callable function object.
  const fn = eval('(' + fnSource + ')');
  return { nextBytes: fn };
}
const testMatrix = [
  {
    group: 'bnpFromNumber',
    cases: [
      {
        input: [
          { parameter: 'a', value: 1 },
          { parameter: 'b', value: 10 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '1',
        description: "When 'a' < 2 the function should initialise the BigInteger to 1 regardless of the RNG. The resulting decimal string must be \"1\"."
      },
      {
        input: [
          { parameter: 'a', value: 5 },
          { parameter: 'b', value: 10 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '17',
        description: "Standard path where 'a' >= 2 and the RNG returns all zero bytes. The generated number is forced to have the MSB set (2^(a‑1)=16) and then made odd (adds 1). The final value should be 17."
      },
      {
        input: [
          { parameter: 'a', value: 16 },
          { parameter: 'b', value: { nextBytes: 'function(x){ x[0]=0x01; x[1]=0x02; x[2]=0x03; }' } }
        ],
        expected: '66051',
        description: "Branch where 'b' is not a number (treated as RNG). The RNG supplies the byte array [0x01,0x02,0x03]; the function builds the integer from these bytes (big‑endian), resulting in 0x010203 = 66051."
      },
      {
        input: [
          { parameter: 'a', value: 0 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '1',
        description: "Edge case where 'a' is 0 (<2). The function should initialise the BigInteger to 1."
      },
      {
        input: [
          { parameter: 'a', value: 4 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '11',
        description: "a=4 bits, RNG returns 0x00. After forcing MSB and oddness the value is 9 (composite). One loop iteration adds 2 → 11 (prime)."
      },
      {
        input: [
          { parameter: 'a', value: 4 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ x[0]=0x06; }' } }
        ],
        expected: '11',
        description: "a=4 bits, RNG returns 0x06. After MSB‑set and oddness the value becomes 15, overflow handling brings it back to 9, then two iterations give 11."
      },
      {
        input: [
          { parameter: 'a', value: 5 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ x[0]=0x04; }' } }
        ],
        expected: '23',
        description: "a=5 bits, RNG returns 0x04. After MSB‑set we have 20, even → +1 = 21 (composite). One loop iteration adds 2 → 23 (prime)."
      },
      {
        input: [
          { parameter: 'a', value: 5 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '17',
        description: "a=5 bits, RNG returns 0x00. After forcing MSB and oddness the value is 17, which is already prime."
      },
      {
        input: [
          { parameter: 'a', value: 8 },
          { parameter: 'b', value: 10 }
        ],
        expected: 'TypeError: c.nextBytes is not a function',
        description: "Missing RNG argument 'c'. The code attempts to call c.nextBytes, which throws a TypeError."
      },
      {
        input: [
          { parameter: 'a', value: 8 },
          { parameter: 'b', value: { nextBytes: 'function(x){ x[0]=0xAA; x[1]=0xBB; }' } },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '170',
        description: "b is a RNG (not a number) and c is ignored. a=8 bits → byte array length 2. After RNG fills [0xAA,0xBB] and t=0 forces x[0]=0, the resulting integer is 0x00AA = 170."
      },
      {
        input: [
          { parameter: 'a', value: 16 },
          { parameter: 'b', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0xFF; }' } }
        ],
        expected: '16777215',
        description: "b is a RNG, a=16 bits → three‑byte array. After RNG fills all bytes with 0xFF and t=0 clears the first byte, the value becomes 0x00FFFFFF = 16777215."
      }
    ]
  },
  {
    group: 'bnpFromNumber_exceptions',
    cases: [
      {
        input: [
          { parameter: 'a', value: 10 },
          { parameter: 'b', value: 20 },
          { parameter: 'c', value: {} }
        ],
        expected: 'TypeError: c.nextBytes is not a function',
        description: "When the certainty argument (b) is a number the function expects a RNG object (c) with a `nextBytes` method. Supplying an object without that method causes a TypeError."
      },
      {
        input: [
          { parameter: 'a', value: 12 },
          { parameter: 'b', value: {} }
        ],
        expected: 'TypeError: b.nextBytes is not a function',
        description: "When the second argument (b) is not a number the code treats it as an RNG. Providing an object that lacks `nextBytes` results in a TypeError."
      },
      {
        input: [
          { parameter: 'a', value: 12 },
          { parameter: 'b', value: { nextBytes: "function(x){ throw new Error('rng failure'); }" } }
        ],
        expected: 'Error: rng failure',
        description: "The RNG’s `nextBytes` method throws an exception. The error should propagate out of `bnpFromNumber` unchanged."
      },
      {
        input: [
          { parameter: 'a', value: -9 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: 'RangeError: Invalid array length',
        description: "A negative bit‑length that yields a negative array size triggers a RangeError when constructing the byte array."
      },
      {
        input: [
          { parameter: 'a', value: -1 },
          { parameter: 'b', value: 5 },
          { parameter: 'c', value: { nextBytes: 'function(x){ for(var i=0;i<x.length;i++) x[i]=0; }' } }
        ],
        expected: '0',
        description: "Edge case where `a` is -1. The computed array length becomes 0, resulting in an empty byte array. `fromString` receives an empty array and produces the integer value 0."
      }
    ]
  }
];

describe('jsbn.BigInteger.prototype.fromNumber', function () {
  const BigInteger = node_forge.jsbn.BigInteger;

  // a deterministic RNG that always writes zeros
  const zeroRng = {
    nextBytes: function (arr) {
      for (let i = 0; i < arr.length; ++i) {
        arr[i] = 0;
      }
    }
  };

  before(function () {
    // nothing to initialise globally
  });

  beforeEach(function () {
    // nothing to initialise per test
  });

  afterEach(function () {
    // nothing to clean up per test
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should set value to 1 when a < 2 (b is a number)', function () {
    const bi = new BigInteger();
    // b is a number (certainty), c is the RNG – we pass zeroRng but it is ignored for a < 2
    bi.fromNumber(1, 1, zeroRng);
    assert.strictEqual(bi.compareTo(BigInteger.ONE), 0, 'BigInteger should be equal to ONE');
  });

  it('should create a zero value when a >= 2 and b is a RNG (non‑number)', function () {
    const bi = new BigInteger();
    // a = 8 bits, b = RNG (zeroRng); no certainty argument, so it follows the else‑branch
    bi.fromNumber(8, zeroRng);
    assert.strictEqual(bi.compareTo(BigInteger.ZERO), 0, 'BigInteger should be equal to ZERO');
  });

    it('should correctly generate numbers for all valid input combinations', function () {
        const group = testMatrix.find(g => g.group === 'bnpFromNumber');
        group.cases.forEach(testCase => {
          const { a, b, c } = (() => {
            const params = {};
            testCase.input.forEach(p => { params[p.parameter] = p.value; });
            return params;
          })();
    
          const bi = new BigInteger();
    
          // Build RNG objects when they are supplied
          const rngB = typeof b === 'object' && b !== null ? buildRng(b) : undefined;
          const rngC = typeof c === 'object' && c !== null ? buildRng(c) : undefined;
    
          // The function signature is (a, b, c).  When an argument is undefined we
          // simply omit it – JavaScript will treat the missing argument as undefined.
          // This mirrors the way the original library is used.
          if (rngB && rngC) {
            bi.fromNumber(a, rngB, rngC);
          } else if (rngB) {
            bi.fromNumber(a, rngB);
          } else if (rngC) {
            // This situation does not occur in the supplied matrix but we keep the
            // call shape for completeness.
            bi.fromNumber(a, b, rngC);
          } else {
            bi.fromNumber(a, b);
          }
    
          // Expected result can be a numeric string or an error description.
          // For this test block we only have numeric strings.
          assert.strictEqual(
            bi.toString(),
            testCase.expected,
            `Failed case: ${testCase.description}`
          );
        });
      });

    it('should throw the correct errors for invalid arguments', function () {
        const group = testMatrix.find(g => g.group === 'bnpFromNumber_exceptions');
        group.cases.forEach(testCase => {
          const { a, b, c } = (() => {
            const params = {};
            testCase.input.forEach(p => { params[p.parameter] = p.value; });
            return params;
          })();
    
          const bi = new BigInteger();
    
          const rngB = typeof b === 'object' && b !== null ? buildRng(b) : undefined;
          const rngC = typeof c === 'object' && c !== null ? buildRng(c) : undefined;
    
          // Wrap the call in a function so that `assert.throws` can capture it.
          const call = () => {
            if (rngB && rngC) {
              bi.fromNumber(a, rngB, rngC);
            } else if (rngB) {
              bi.fromNumber(a, rngB);
            } else if (rngC) {
              bi.fromNumber(a, b, rngC);
            } else {
              bi.fromNumber(a, b);
            }
          };
    
          // Determine the expected error type and message.
          const [expectedName, expectedMsg] = (() => {
            const parts = testCase.expected.split(': ');
            return [parts[0], parts[1] || ''];
          })();
    
          assert.throws(
            call,
            err => {
              // Verify both constructor name and message.
              return err.name === expectedName && err.message === expectedMsg;
            },
            `Expected ${testCase.expected} for case: ${testCase.description}`
          );
        });
      });
});
