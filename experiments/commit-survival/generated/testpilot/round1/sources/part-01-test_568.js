let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('\n')
      .filter(l => l && !l.startsWith('-----')); // drop empty lines and header/footer
    for (const line of lines) {
      assert.ok(line.length <= maxLine, `Line length ${line.length} exceeds maxLine ${maxLine}`);
    }

    // The custom PEM should also have proper header/footer
    assert.ok(pemCustom.startsWith('-----BEGIN PKCS7-----'), 'Custom PEM should start with header');
    assert.ok(pemCustom.trim().endsWith('-----END PKCS7-----'), 'Custom PEM should end with footer');

    done();
  });
});