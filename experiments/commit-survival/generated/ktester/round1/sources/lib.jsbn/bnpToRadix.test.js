const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper to create a BigInteger from a decimal string.
 * All test cases use base‑10 input strings, so we keep the radix fixed.
 *
 * @param {string} decStr – decimal representation of the integer
 * @returns {BigInteger}
 */
function makeBigInt(decStr) {
  return new node_forge.jsbn.BigInteger(decStr, 10);
}

describe('jsbn.BigInteger.prototype.toRadix', function () {
  // Shared variable that will hold the BigInteger instance used in tests
  let bigInt;

  before(function () {
    // No global initialization required for the library itself
  });

  beforeEach(function () {
    // Create a fresh BigInteger instance for each test to avoid state leakage.
    bigInt = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
  });

  afterEach(function () {
    bigInt = null;
  });

  after(function () {
    // No cleanup needed for node-forge
  });

  // ----- Example test cases -------------------------------------------------
  it('should return the correct decimal string (radix 10)', function () {
    const result = bigInt.toRadix(10);
    assert.strictEqual(result, '12345678901234567890');
  });

  it('should return the correct hexadecimal string (radix 16)', function () {
    const result = bigInt.toRadix(16);
    const expected = 'ab54a98ceb1f0ad2';
    assert.strictEqual(result, expected);
  });

  it('should return the correct binary string (radix 2)', function () {
    const result = bigInt.toRadix(2);
    const expected =
      '1010101101010100101010011000110011101011000111110000101011010010';
    assert.strictEqual(result, expected);
  });

  it('should handle radix 36 (max supported) correctly', function () {
    const result = bigInt.toRadix(36);
    // Use native BigInt to obtain the authoritative base‑36 representation.
    const expected = BigInt('12345678901234567890').toString(36);
    assert.strictEqual(result, expected);
  });

  it('should return "0" for zero regardless of radix', function () {
    // Construct zero via a decimal string – the numeric constructor triggers
    // a different code path that expects a random number generator.
    const zero = new node_forge.jsbn.BigInteger('0', 10);
    assert.strictEqual(zero.toRadix(2), '0');
    assert.strictEqual(zero.toRadix(10), '0');
    assert.strictEqual(zero.toRadix(36), '0');
  });

  it('should return "0" for negative zero (signum 0) and any radix', function () {
    const negZero = new node_forge.jsbn.BigInteger('0', 10);
    assert.strictEqual(negZero.toRadix(8), '0');
  });

  it('should throw no error for the default radix (10) when omitted', function () {
    const result = bigInt.toRadix(); // default is 10
    assert.strictEqual(result, '12345678901234567890');
  });

  it('should return "0" when the radix is out of supported range', function () {
    // According to implementation, radices <2 or >36 fallback to "0"
    const resultLow = bigInt.toRadix(1);
    const resultHigh = bigInt.toRadix(37);
    assert.strictEqual(resultLow, '0');
    assert.strictEqual(resultHigh, '0');
  });

  // ----- Additional exhaustive tests ---------------------------------------
  it('bnpToRadix – default radix and simple conversion', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '12345' }, { parameter: 'radix', value: null }],
        expected: '12345',
        description:
          'When radix is null the function should default to decimal (base‑10) and return the normal string representation of a positive integer.'
      },
      {
        input: [{ parameter: 'value', value: '0' }, { parameter: 'radix', value: 16 }],
        expected: '0',
        description:
          'Zero value should trigger the early‑return branch (signum() == 0) and produce "0" for any valid radix.'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = radix === null ? bi.toRadix() : bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – invalid radix handling', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '255' }, { parameter: 'radix', value: 1 }],
        expected: '0',
        description: 'Radix less than 2 is illegal; the function must return "0" immediately.'
      },
      {
        input: [{ parameter: 'value', value: '255' }, { parameter: 'radix', value: 37 }],
        expected: '0',
        description: 'Radix greater than 36 is illegal; the function must return "0" immediately.'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – single‑chunk conversion (while‑loop not entered)', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '12345' }, { parameter: 'radix', value: 10 }],
        expected: '12345',
        description:
          'Number is smaller than b^cs (10^8 for DB=28), so after the first divRemTo the quotient y is zero and the while‑loop is skipped.'
      },
      {
        input: [{ parameter: 'value', value: '255' }, { parameter: 'radix', value: 16 }],
        expected: 'ff',
        description:
          'Hexadecimal conversion of a value (< 16^6) where the while‑loop is not executed; result must be lower‑case as defined by BI_RM.'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – multi‑chunk conversion (while‑loop executed)', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '12345678901234567890' }, { parameter: 'radix', value: 10 }],
        expected: '12345678901234567890',
        description:
          'Decimal number larger than 10^8 causes the while‑loop to run several iterations, but the final string must equal the normal decimal representation.'
      },
      {
        input: [{ parameter: 'value', value: '20015998343868' }, { parameter: 'radix', value: 16 }],
        expected: '123456789abc',
        description:
          'Hexadecimal conversion where the number exceeds 16^6, forcing at least two iterations of the loop; the output must be lower‑case without a leading sign.'
      },
      {
        input: [{ parameter: 'value', value: '72057594037927936' }, { parameter: 'radix', value: 2 }],
        // Compute the expected binary representation dynamically to avoid off‑by‑one errors.
        expected: BigInt('72057594037927936').toString(2),
        description:
          'Binary conversion of 2^56 (> 2^28) requires multiple chunks; the resulting binary string should consist of a leading ‘1’ followed by 56 zeros.'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – negative numbers handling', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '-12345' }, { parameter: 'radix', value: 10 }],
        expected: '-12345',
        description:
          'Negative decimal value should be prefixed with a minus sign and the absolute value converted in base‑10.'
      },
      {
        input: [{ parameter: 'value', value: '-5' }, { parameter: 'radix', value: 2 }],
        expected: '-101',
        description:
          'Negative binary conversion: the sign is handled first, then the magnitude (5) is rendered as "101".'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – radix 32 conversion', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '123456789' }, { parameter: 'radix', value: 32 }],
        expected: '3lnj8l',
        description: 'Base‑32 uses digits 0‑9 and a‑v. 123456789₁₀ converts to 3lnj8l₃₂.'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – radix 4 conversion', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '255' }, { parameter: 'radix', value: 4 }],
        expected: '3333',
        description: 'Base‑4 representation of 255₁₀ is 3333₄ (4³·3 + 4²·3 + 4¹·3 + 4⁰·3).'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – leading zero padding in multi‑chunk conversion', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '268435457' }, { parameter: 'radix', value: 16 }],
        expected: '10000001',
        description:
          'Number equals a+1 where a = 16⁷. The algorithm must pad the lower chunk with leading zeros ("0000001") before concatenating, yielding "10000001".'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – octal conversion (radix 8) simple case', function () {
    const cases = [
      {
        input: [{ parameter: 'value', value: '511' }, { parameter: 'radix', value: 8 }],
        expected: '777',
        description: '511₁₀ is exactly 777₈; this checks correct handling of radix 8 without entering the multi‑chunk loop.'
      }
    ];

    cases.forEach(({ input, expected }) => {
      const val = input[0].value;
      const radix = input[1].value;
      const bi = makeBigInt(val);
      const result = bi.toRadix(radix);
      assert.strictEqual(result, expected, `value=${val}, radix=${radix}`);
    });
  });

  it('bnpToRadix – exception scenarios', function () {
    // 1. Symbol as radix – should throw TypeError because Symbol cannot be compared.
    const sym = Symbol('radix');
    const bi1 = makeBigInt('12345');
    assert.throws(() => {
      bi1.toRadix(sym);
    }, TypeError, 'Symbol radix should cause TypeError');

    // 2. Object with valueOf throwing – original error must propagate.
    const badObj = {
      valueOf() {
        throw new Error('bad radix');
      }
    };
    const bi2 = makeBigInt('255');
    assert.throws(() => {
      bi2.toRadix(badObj);
    }, /bad radix/, 'Object radix with throwing valueOf should propagate the original error');

    // 3. Calling the method with a null `this` – should throw TypeError.
    assert.throws(() => {
      // Directly invoke the prototype function with a null context.
      BigInteger.prototype.toRadix.call(null, 10);
    }, TypeError, 'Calling toRadix with null this should throw TypeError');
  });
});
