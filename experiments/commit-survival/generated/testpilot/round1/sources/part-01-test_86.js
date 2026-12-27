// test_node_forge.js
const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

const { describe, it } = mocha;

describe('test node_forge', function () {
  it('\r\n');

    // 3a. Every line (except possibly the last) must be exactly maxLineLength chars
    lines.forEach((line, idx) => {
      // The last line can be shorter
      if (idx < lines.length - 1) {
        assert.strictEqual(
          line.length,
          maxLineLength,
          `Line ${idx + 1} length is not ${maxLineLength}`
        );
      } else {
        // last line can be <= maxLineLength
        assert.ok(
          line.length <= maxLineLength,
          `Last line length exceeds ${maxLineLength}`
        );
      }
    });

    // 3b. Removing the CRLFs should give the same result as encoding without a line limit
    const encodedNoLines = encode(longBuf);
    const recombined = lines.join('');
    assert.strictEqual(
      recombined,
      encodedNoLines,
      'Recombined lines do not match un‑broken base64 output'
    );

    // -------------------------------------------------
    // All checks passed – finish the test
    // -------------------------------------------------
    done();
  });
});