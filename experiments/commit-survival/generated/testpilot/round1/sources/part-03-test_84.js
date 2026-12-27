/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('\n');

    // Every line except possibly the last must be exactly `maxline` characters long
    lines.forEach((line, idx) => {
      // The last line may be shorter, but all others must match maxline
      if (idx < lines.length - 1) {
        assert.strictEqual(
          line.length,
          maxline,
          `Line ${idx + 1} length should be ${maxline}`
        );
      } else {
        // The final line can be any length > 0 (or 0 if the input was empty)
        assert.ok(
          line.length <= maxline,
          `Final line length (${line.length}) should not exceed ${maxline}`
        );
      }
    });

    // Re‑assemble the lines (remove the newlines) and verify the round‑trip again
    const reassembled = lines.join('');
    const decodedBinary = forge.util.binary.base58.decode(reassembled);
    const decoded = fromBinary(decodedBinary);
    assert.strictEqual(
      decoded,
      longStr,
      'Decoded value after removing line breaks should match the original'
    );
  });
});