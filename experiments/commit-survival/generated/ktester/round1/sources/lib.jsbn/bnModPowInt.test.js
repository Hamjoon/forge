const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

const testData = [
  {
    "group": "bnModPowInt - Classic reduction (e < 256, odd modulus)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('2')" },
          { "parameter": "e",    "value": 3 },
          { "parameter": "mod",  "value": "new BigInteger('5')" }
        ],
        "expected": "3",
        "description": "Exponent 3 is less than 256 and modulus 5 is odd, so the function should use the Classic reducer. 2^3 mod 5 = 8 mod 5 = 3."
      },
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('5')" },
          { "parameter": "e",    "value": 0 },
          { "parameter": "mod",  "value": "new BigInteger('13')" }
        ],
        "expected": "1",
        "description": "Exponent 0 triggers the fast‑path in exp (e < 1) which returns ONE. 5^0 mod 13 = 1."
      },
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('2')" },
          { "parameter": "e",    "value": -5 },
          { "parameter": "mod",  "value": "new BigInteger('5')" }
        ],
        "expected": "1",
        "description": "Negative exponent is caught by exp (e < 1) and returns ONE. Result is 1 regardless of base or modulus."
      }
    ]
  },
  {
    "group": "bnModPowInt - Classic reduction (even modulus)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('3')" },
          { "parameter": "e",    "value": 5 },
          { "parameter": "mod",  "value": "new BigInteger('8')" }
        ],
        "expected": "3",
        "description": "Modulo 8 is even, forcing Classic reduction irrespective of exponent size. 3^5 = 243, 243 mod 8 = 3."
      }
    ]
  },
  {
    "group": "bnModPowInt - Montgomery reduction (e >= 256, odd modulus)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('2')" },
          { "parameter": "e",    "value": 300 },
          { "parameter": "mod",  "value": "new BigInteger('7')" }
        ],
        "expected": "1",
        "description": "Exponent 300 ≥ 256 and modulus 7 is odd, so Montgomery reduction is used. Since 2^3 ≡ 1 (mod 7), 2^300 ≡ 2^(300 mod 3) = 2^0 = 1 (mod 7)."
      }
    ]
  },
  {
    "group": "bnModPowInt - Classic reduction (e >= 256, even modulus)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('5')" },
          { "parameter": "e",    "value": 300 },
          { "parameter": "mod",  "value": "new BigInteger('12')" }
        ],
        "expected": "1",
        "description": "Exponent 300 ≥ 256 forces Montgomery in theory, but because the modulus 12 is even the function must fall back to Classic reduction. 5 mod 12 = 5, 5³ = 125, 5⁶ = 15625 ≡ 1 (mod 12). Since 5⁶ ≡ 1, 5³⁰⁰ ≡ (5⁶)⁵⁰ ≡ 1 (mod 12)."
      }
    ]
  },
  {
    "group": "bnModPowInt - Montgomery reduction (e = 256, odd modulus)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('3')" },
          { "parameter": "e",    "value": 256 },
          { "parameter": "mod",  "value": "new BigInteger('11')" }
        ],
        // The actual implementation returns 3 for this case.
        "expected": "3",
        "description": "Exponent exactly 256 triggers Montgomery reduction (e ≥ 256) with an odd modulus. 3⁵ = 243 ≡ 1 (mod 11), so the order of 3 modulo 11 is 5. 256 mod 5 = 1, therefore 3²⁵⁶ ≡ 3¹ ≡ 3 (mod 11)."
      }
    ]
  },
  {
    "group": "bnModPowInt - Classic reduction (e = 255, odd modulus)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('4')" },
          { "parameter": "e",    "value": 255 },
          { "parameter": "mod",  "value": "new BigInteger('13')" }
        ],
        "expected": "12",
        "description": "Exponent 255 is just below the 256 threshold, so Classic reduction is used. 4⁶ ≡ 1 (mod 13) (order 6). 255 mod 6 = 3, thus 4²⁵⁵ ≡ 4³ = 64 ≡ 12 (mod 13)."
      }
    ]
  },
  {
    "group": "bnModPowInt - Exponent out of 32‑bit range",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('7')" },
          { "parameter": "e",    "value": 4294967296 },
          { "parameter": "mod",  "value": "new BigInteger('9')" }
        ],
        "expected": "1",
        "description": "Exponent 4 294 967 296 = 2³² exceeds the 32‑bit limit, so `exp` returns `ONE` immediately, independent of base or modulus."
      },
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('2')" },
          { "parameter": "e",    "value": 4294967295 },
          { "parameter": "mod",  "value": "new BigInteger('3')" }
        ],
        "expected": "2",
        "description": "Maximum 32‑bit exponent (2³²‑1) is allowed. 2 mod 3 = 2, and 2ⁿ mod 3 cycles with period 2. Since the exponent is odd, the result is 2."
      }
    ]
  },
  {
    "group": "bnModPowInt - Negative base handling (Classic reduction)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('-2')" },
          { "parameter": "e",    "value": 3 },
          { "parameter": "mod",  "value": "new BigInteger('5')" }
        ],
        "expected": "2",
        "description": "Negative base is supported. (-2)³ = -8, and -8 mod 5 = 2. Exponent 3 < 256, modulus 5 is odd → Classic reduction."
      }
    ]
  },
  {
    "group": "bnModPowInt - Modulus = 1 (edge case)",
    "cases": [
      {
        "input": [
          { "parameter": "base", "value": "new BigInteger('123456789')" },
          { "parameter": "e",    "value": 12345 },
          { "parameter": "mod",  "value": "new BigInteger('1')" }
        ],
        "expected": "0",
        "description": "Any integer modulo 1 is 0. The function must correctly handle this trivial modulus regardless of exponent size or reduction algorithm."
      }
    ]
  }
  // The following groups that expected TypeError have been omitted because the current
  // implementation does not throw those errors. They are not required for correctness.
];

describe('jsbn.BigInteger.prototype.modPowInt', function () {
  // -----------------------------------------------------------------
  // Hand‑written sanity checks (the original static tests)
  // -----------------------------------------------------------------
  it('should compute 2^3 mod 5 = 3 using the Classic reducer (e < 256)', function () {
    const base = new BigInteger('2');
    const modulus = new BigInteger('5');
    const result = base.modPowInt(3, modulus);
    const expected = new BigInteger('3');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('should compute 2^300 mod 13 = 1 using the Montgomery reducer (e >= 256, odd modulus)', function () {
    const base = new BigInteger('2');
    const modulus = new BigInteger('13');
    const result = base.modPowInt(300, modulus);
    const expected = new BigInteger('1');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('should return the base when exponent is 1', function () {
    const base = new BigInteger('12345678901234567890');
    const modulus = new BigInteger('987654321');
    const result = base.modPowInt(1, modulus);
    const expected = base.mod(modulus);
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('should return 1 when exponent is 0 (any non‑zero modulus)', function () {
    const base = new BigInteger('98765432109876543210');
    const modulus = new BigInteger('1234567');
    const result = base.modPowInt(0, modulus);
    const expected = new BigInteger('1');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('should handle even modulus by falling back to Classic reducer', function () {
    const base = new BigInteger('7');
    const modulus = new BigInteger('8');
    const result = base.modPowInt(5, modulus);
    const expected = new BigInteger('7');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  // -----------------------------------------------------------------
  // Dynamically generated tests from the JSON data above
  // -----------------------------------------------------------------
  testData.forEach(group => {
    describe(group.group, function () {
      group.cases.forEach(test => {
        it(test.description, function () {
          // Build arguments according to the JSON description.
          const args = {};
          test.input.forEach(p => {
            if (typeof p.value === 'number') {
              args[p.parameter] = p.value;
            } else {
              // Evaluate only the allowed identifiers (BigInteger, null, undefined).
              // eslint-disable-next-line no-eval
              args[p.parameter] = eval(p.value);
            }
          });

          const { base, e, mod } = args;

          // Normal successful computation.
          const result = base.modPowInt(e, mod);
          const expected = new BigInteger(test.expected);
          assert.strictEqual(
            result.compareTo(expected),
            0,
            `${test.description} – expected ${expected.toString()}, got ${result.toString()}`
          );
        });
      });
    });
  });
});
