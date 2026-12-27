const assert = require('assert');
const node_forge = require('node-forge');

describe('util.inflate', function () {
  // A simple mock “flash” API that just returns the input data unchanged.
  const identityApi = {
    inflate: function (b64) {
      // b64 is a base64‑encoded string of the input bytes.
      // Decode it back to binary, then re‑encode it to base64.
      const decoded = node_forge.util.decode64(b64);
      return { rval: node_forge.util.encode64(decoded) };
    }
  };

  // A mock API that simulates a failure by returning {rval: null}.
  const nullRvalApi = {
    inflate: function () {
      return { rval: null };
    }
  };

  it('should correctly inflate data when the API returns the same data', function () {
    const original = 'Hello, 🌍!'; // includes a multibyte Unicode character

    // Convert the UTF‑8 string to a binary‑encoded string before inflating.
    const utf8Binary = node_forge.util.encodeUtf8(original);

    // util.inflate works with binary strings; we keep raw = false (default behavior).
    const inflatedBinary = node_forge.util.inflate(identityApi, utf8Binary, false);

    // Convert the resulting binary string back to a UTF‑8 string.
    const result = node_forge.util.decodeUtf8(inflatedBinary);

    assert.strictEqual(result, original);
  });

  it('should ignore the raw flag (behaviour is identical for true/false)', function () {
    const original = 'Binary\x00Data\xFF';
    const resultTrue = node_forge.util.inflate(identityApi, original, true);
    const resultFalse = node_forge.util.inflate(identityApi, original, false);
    assert.strictEqual(resultTrue, original);
    assert.strictEqual(resultFalse, original);
  });

  it('should return null when the API reports an error (rval === null)', function () {
    const original = 'some data';
    const result = node_forge.util.inflate(nullRvalApi, original, false);
    assert.strictEqual(result, null);
  });
});
