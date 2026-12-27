// test_ssh_public_key.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  // RSA key generation can occasionally take a bit longer than the default 2 s.
  // Give the test a larger timeout to avoid false failures.
  this.timeout(5000);

  it(' ');
      // OpenSSH format: "ssh-rsa <base64‑encoded‑key> <comment>"
      assert.strictEqual(parts.length, 3, 'OpenSSH string should have three parts');
      assert.strictEqual(parts[0], 'ssh-rsa', 'First part must be the key type');
      assert.strictEqual(parts[2], comment, 'Third part must be the comment');

      // Verify that the middle part is valid Base64 data
      const decoded = Buffer.from(parts[1], 'base64');
      assert.ok(decoded.length > 0, 'Base64‑encoded key should decode to non‑empty data');

      // All checks passed – finish the async test
      done();
    });
  });
});