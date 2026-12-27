// test_225.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge PEM handling', function () {
  it('\n').filter(l => l.length > 0);
    const shortBody = shortLines.slice(1, -1);
    shortBody.forEach(line => {
      assert.ok(
        line.length <= 20,
        `Short PEM line length should be <= 20, got ${line.length}`
      );
    });

    // Also ensure the header/footer are still correct
    assert.strictEqual(shortLines[0], '-----BEGIN PUBLIC KEY-----');
    assert.strictEqual(
      shortLines[shortLines.length - 1],
      '-----END PUBLIC KEY-----'
    );
  });
});