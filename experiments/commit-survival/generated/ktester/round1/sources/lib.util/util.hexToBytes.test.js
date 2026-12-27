const assert = require('assert');
const node_forge = require('node-forge');

describe('util.hexToBytes', function () {
  // No special setup/teardown needed for this pure function
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should convert an even‑length hex string to the correct binary string', function () {
    const hex = 'deadbeef';
    const result = node_forge.util.hexToBytes(hex);
    // Convert the binary string to a Buffer for easy comparison
    const buf = Buffer.from(result, 'binary');
    assert.strictEqual(buf.toString('hex'), hex);
  });

  it('should handle an odd‑length hex string (first char alone)', function () {
    const hex = 'abc'; // should be interpreted as 0x0a followed by 0xbc
    const expected = Buffer.from([0x0a, 0xbc]);
    const result = node_forge.util.hexToBytes(hex);
    const buf = Buffer.from(result, 'binary');
    assert.deepStrictEqual(buf, expected);
  });

  it('should return an empty string for empty input', function () {
    const result = node_forge.util.hexToBytes('');
    assert.strictEqual(result, '');
  });

  it('should be case‑insensitive (upper‑case hex)', function () {
    const hexLower = 'cafebabe';
    const hexUpper = 'CAFE BABE'.replace(/\s/g, '');
    const resultLower = node_forge.util.hexToBytes(hexLower);
    const resultUpper = node_forge.util.hexToBytes(hexUpper);
    assert.strictEqual(resultLower, resultUpper);
    // Verify the bytes are correct
    const buf = Buffer.from(resultLower, 'binary');
    assert.strictEqual(buf.toString('hex'), hexLower);
  });

  it('should tolerate non‑hex characters by converting them to NaN (resulting in 0)', function () {
    const hex = 'zz12'; // 'z' is not a hex digit
    const result = node_forge.util.hexToBytes(hex);
    const buf = Buffer.from(result, 'binary');
    // parseInt('zz',16) => NaN, String.fromCharCode(NaN) => char code 0
    // The function processes two‑character groups, so 'zz' yields one zero byte,
    // and '12' yields 0x12. Expected buffer length is therefore 2.
    const expected = Buffer.from([0x00, 0x12]);
    assert.deepStrictEqual(buf, expected);
  });

  it('should correctly convert hex strings to binary strings', function () {
    const cases = [
      {
        input: '00ff10',
        expected: '\u0000ÿ\u0010',
        description: 'Even‑length hex string; each pair of characters is converted to the corresponding byte.'
      },
      {
        input: 'abc',
        expected: '\n¼',
        description: 'Odd‑length hex string; first char alone (0xA) then 0xBC.'
      },
      {
        input: '',
        expected: '',
        description: 'Empty string should return an empty binary string.'
      },
      {
        input: 'A1B2',
        expected: '¡²',
        description: 'Upper‑case hex characters are accepted and correctly parsed.'
      },
      {
        input: '0',
        expected: '\u0000',
        description: 'Single‑character odd length; the lone nibble is interpreted as a full byte with value 0.'
      },
      {
        input: 'g1',
        expected: '\u0000',
        description: 'Invalid hex character results in NaN → char code 0.'
      },
      {
        input: '0123456789abcdef',
        expected: '\u0001#Eg\u0089«Íï',
        description: 'Long even‑length hex string covering multiple bytes.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const result = node_forge.util.hexToBytes(input);
      // The function returns a binary‑encoded string; we compare it directly.
      assert.strictEqual(
        result,
        expected,
        `Failed case: ${description} (input="${input}")`
      );
    });
  });

  it('should throw TypeError for missing or null argument', function () {
    const cases = [
      {
        // No argument passed – `hex` is undefined
        args: [],
        description: 'Calling util.hexToBytes with no argument makes `hex` undefined.'
      },
      {
        // Explicit null argument
        args: [null],
        description: 'Calling util.hexToBytes with `null` causes a TypeError.'
      }
    ];

    cases.forEach(({ args, description }) => {
      assert.throws(
        () => {
          // Spread args to support both zero‑arg and one‑arg calls
          node_forge.util.hexToBytes(...args);
        },
        TypeError,
        `Expected TypeError for case: ${description}`
      );
    });
  });
});
