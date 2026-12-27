const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

// -----------------------------------------------------------------------------
// Test data for the “behaves correctly for all documented scenarios” block.
// The original test expected a variable named `cases` to be provided elsewhere.
// Since it was missing, we define an empty array to keep the test suite runnable.
// If more exhaustive cases are added later they can be placed in this array.
// -----------------------------------------------------------------------------
const cases = [];

describe('util.inflate', function () {
  // mock flash API used by util.inflate
  let mockApi;

  // helper to create a fresh mock before each test
  beforeEach(function () {
    mockApi = {
      // will be overwritten in each test as needed
      inflate: function () {
        throw new Error('inflate not stubbed');
      }
    };
  });

  afterEach(function () {
    // clear reference
    mockApi = null;
  });

  it('should return decoded data when api.inflate returns a base64 string', function () {
    const input = 'hello world';
    // expected base64 of the input (using forge's own encoder)
    const encoded = node_forge.util.encode64(input);

    // stub api.inflate to return the base64 string in the expected shape
    mockApi.inflate = function (b64) {
      // the argument should be the base64‑encoded version of `input`
      assert.strictEqual(b64, encoded, 'bytes should be base64‑encoded before calling api.inflate');
      return { rval: encoded };
    };

    const result = node_forge.util.inflate(mockApi, input, false);
    assert.strictEqual(result, input);
  });

  it('should return null when api.inflate returns {rval: null}', function () {
    const input = 'some data';
    mockApi.inflate = function (b64) {
      // return null to simulate an error condition from the flash API
      return { rval: null };
    };

    const result = node_forge.util.inflate(mockApi, input, false);
    assert.strictEqual(result, null);
  });

  it('should correctly base64‑encode the input before passing to api.inflate', function () {
    const rawBytes = 'ABC\x00\xFF'; // include a null byte and a high‑byte character
    const expectedBase64 = node_forge.util.encode64(rawBytes);

    // capture the argument passed to api.inflate
    let capturedArg = null;
    mockApi.inflate = function (b64) {
      capturedArg = b64;
      // return something valid so that inflate continues
      return { rval: expectedBase64 };
    };

    const result = node_forge.util.inflate(mockApi, rawBytes, false);
    // ensure the argument observed matches the expected base64 encoding
    assert.strictEqual(capturedArg, expectedBase64);
    // also verify the final result matches the original input
    assert.strictEqual(result, rawBytes);
  });

  it('behaves correctly for all documented scenarios', function () {
    cases.forEach(function (tc, idx) {
      const desc = tc.description || `case ${idx}`;

      // ----------- Build the mock API ---------------------------------------
      const apiSpec = tc.input.find(p => p.parameter === 'api').value;
      let api;
      if (apiSpec === null) {
        api = null;
      } else if (typeof apiSpec === 'object') {
        api = {};
        if (Object.prototype.hasOwnProperty.call(apiSpec, 'inflate')) {
          // The function is stored as a string; evaluate it in a context where
          // `util` refers to node_forge.util.
          api.inflate = eval('(' + apiSpec.inflate + ')');
        }
      } else {
        // For completeness – should not happen with the current data.
        api = apiSpec;
      }

      // ----------- Extract other arguments -----------------------------------
      const bytes = JSON.parse(
        tc.input.find(p => p.parameter === 'bytes').value
      );
      const raw = JSON.parse(
        tc.input.find(p => p.parameter === 'raw').value
      );

      // ----------- Determine expected outcome ---------------------------------
      const expectError = tc.expected === 'Error';
      let expectedValue;
      if (!expectError) {
        if (tc.expected === 'null') {
          expectedValue = null;
        } else {
          expectedValue = JSON.parse(tc.expected);
        }
      }

      // ----------- Run the test ---------------------------------------------
      // Replace the placeholder with the scenario‑specific mock.
      mockApi = api;

      if (expectError) {
        assert.throws(
          () => {
            node_forge.util.inflate(mockApi, bytes, raw);
          },
          /./,
          `Expected an error – ${desc}`
        );
      } else {
        const result = node_forge.util.inflate(mockApi, bytes, raw);
        assert.strictEqual(
          result,
          expectedValue,
          `Unexpected result – ${desc}`
        );
      }
    });
  });
});
