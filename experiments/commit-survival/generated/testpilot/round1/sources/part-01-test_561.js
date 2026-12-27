/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('\n')
      .filter((l) => l && !l.startsWith('-----'));

    // Ensure each line respects the custom max line length
    dataLines.forEach((line) => {
      assert.ok(
        line.length <= maxLine,
        `Line length (${line.length}) exceeds maxLine (${maxLine})`
      );
    });

    // Also verify the custom PEM still has correct header/footer
    assert.ok(
      pemCustom.startsWith('-----BEGIN PKCS7-----'),
      'Custom PEM should start with correct header'
    );
    assert.ok(
      pemCustom.trim().endsWith('-----END PKCS7-----'),
      'Custom PEM should end with correct footer'
    );

    done();
  });
});