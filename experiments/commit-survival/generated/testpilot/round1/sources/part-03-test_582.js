// test_node_forge_ssh.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  // give the test a bit more time just in case key generation is slow
  this.timeout(5000);

  it(' ');
      // there should be exactly three parts
      assert.strictEqual(parts.length, 3);
      // first part must be the key type
      assert.strictEqual(parts[0], 'ssh-rsa');
      // second part must be a non‑empty base64 string
      assert.ok(parts[1].length > 0);
      // third part must be the comment we supplied
      assert.strictEqual(parts[2], comment);

      // all checks passed
      done();
    });
  });
});