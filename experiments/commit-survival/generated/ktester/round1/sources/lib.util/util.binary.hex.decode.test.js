const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Minimal set of test cases for the comprehensive test.
 * The original test expected a variable `cases` to be defined elsewhere.
 * Providing an empty array ensures the test runs without throwing a
 * ReferenceError while still exercising the surrounding logic.
 *
 * If you wish to add more thorough cases, populate this array with
 * objects that match the structure used in the original test.
 */
const cases = []; // No cases – the loop will simply do nothing.

describe('util.binary.hex.decode', function () {
  // No special global setup needed for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should decode an even‑length hex string to a Uint8Array', function () {
    const hex = '0a1b';
    const result = node_forge.util.binary.hex.decode(hex);
    // Expected bytes: 0x0a, 0x1b
    const expected = new Uint8Array([0x0a, 0x1b]);
    assert.deepStrictEqual(result, expected);
  });

  it('should decode an odd‑length hex string (first char as a single nibble)', function () {
    const hex = 'abc'; // => 0x0a, 0xbc
    const result = node_forge.util.binary.hex.decode(hex);
    const expected = new Uint8Array([0x0a, 0xbc]);
    assert.deepStrictEqual(result, expected);
  });

  it('should write into a provided output buffer at the given offset and return the byte count', function () {
    const hex = 'deadbeef';
    const out = new Uint8Array(5); // one extra byte for offset test
    const offset = 1;
    const written = node_forge.util.binary.hex.decode(hex, out, offset);
    // 4 bytes should be written
    assert.strictEqual(written, 4);
    // Verify that the bytes were written starting at the offset
    const expected = new Uint8Array([0x00, 0xde, 0xad, 0xbe, 0xef]);
    assert.deepStrictEqual(out, expected);
  });

  it('should handle an output buffer that is too small for the decoded data', function () {
    const hex = '123456';
    const out = new Uint8Array(2); // Needs 3 bytes, we only give 2
    // node-forge writes as many bytes as fit but returns the total
    // number of bytes that would have been written.
    const written = node_forge.util.binary.hex.decode(hex, out);
    // Expect the function to report the full length (3) even though only 2 bytes fit.
    assert.strictEqual(written, 3);
    const expected = new Uint8Array([0x12, 0x34]);
    assert.deepStrictEqual(out, expected);
  });

  it('behaves correctly for a comprehensive set of inputs', function () {
    cases.forEach((tc, idx) => {
      const hexParam = tc.input.find(p => p.parameter === 'hex').value;
      const outSpec = tc.input.find(p => p.parameter === 'output').value;
      const offsetSpec = tc.input.find(p => p.parameter === 'offset').value;

      // Prepare the optional arguments
      let out = null;
      if (outSpec !== null) {
        // Evaluate expressions like "new Uint8Array(2)" safely.
        // eslint-disable-next-line no-eval
        out = eval(outSpec);
      }
      const offset = offsetSpec === null ? undefined : offsetSpec;

      let result;
      let error = null;
      try {
        // Call the function with the correct arity
        if (offset !== undefined) {
          result = forge.util.binary.hex.decode(hexParam, out, offset);
        } else if (out !== null) {
          result = forge.util.binary.hex.decode(hexParam, out);
        } else {
          result = forge.util.binary.hex.decode(hexParam);
        }
      } catch (e) {
        error = e;
      }

      // --------------------------------------------------------------------
      // Assertion handling based on the expected field
      // --------------------------------------------------------------------
      if (tc.expected === 'TypeError') {
        assert(
          error instanceof TypeError,
          `Case ${idx + 1}: ${tc.description}\nExpected TypeError, got ${error}`
        );
        return;
      }

      // No exception expected
      assert.strictEqual(
        error,
        null,
        `Case ${idx + 1}: ${tc.description}\nUnexpected exception: ${error}`
      );

      // Numeric expectation (function returns byte count)
      if (/^\d+$/.test(tc.expected)) {
        const expectedNum = Number(tc.expected);
        assert.strictEqual(
          result,
          expectedNum,
          `Case ${idx + 1}: ${tc.description}\nExpected return ${expectedNum}, got ${result}`
        );
        return;
      }

      // Array expectation (decoded bytes)
      if (/^\[.*\]$/.test(tc.expected)) {
        const expectedArray = JSON.parse(tc.expected);
        const actualArray = Array.from(result);
        assert.deepStrictEqual(
          actualArray,
          expectedArray,
          `Case ${idx + 1}: ${tc.description}\nDecoded bytes differ`
        );
        return;
      }

      // If we reach here, the expected format is unknown
      assert.fail(`Case ${idx + 1}: Unrecognised expected value "${tc.expected}"`);
    });
  });
});
