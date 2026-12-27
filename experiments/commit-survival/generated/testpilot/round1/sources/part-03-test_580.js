let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it(' ');
      assert.strictEqual(parts[0], 'ssh-rsa', 'Key type should be ssh-rsa');
      assert.ok(parts[1].length > 0, 'Base64 part should not be empty');

      // Re‑assemble comment (in case it contains spaces) and compare
      const commentOut = parts.slice(2).join(' ');
      assert.strictEqual(commentOut, comment, 'Comment should be preserved');

      // ---- verify the base64 payload ----
      const b64 = parts[1];
      const decoded = Buffer.from(b64, 'base64');
      assert.ok(decoded.length > 0, 'Decoded payload should not be empty');

      // The payload is a binary SSH string: length-prefixed "ssh-rsa", e, n
      const binaryStr = decoded.toString('binary');
      const buf = node_forge.util.createBuffer(binaryStr);
      const typeLen = buf.getInt32();
      const type = buf.getBytes(typeLen);
      assert.strictEqual(type, 'ssh-rsa', 'Decoded payload should start with "ssh-rsa"');

      // If we reach here, the OpenSSH public key looks correct
      done();
    });
  });
});