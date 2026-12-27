// test/node_forge_ssh.test.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  it(' ');
        // Expect exactly three parts
        assert.strictEqual(parts.length, 3, 'Result must contain three space‑separated parts');
        // First part must be the SSH identifier
        assert.strictEqual(parts[0], 'ssh-rsa', 'First part should be "ssh-rsa"');
        // Second part must be valid base64 (decode it to ensure it’s not garbage)
        const decoded = Buffer.from(parts[1], 'base64');
        assert(decoded.length > 0, 'Base64 payload should decode to a non‑empty buffer');
        // Third part must be the comment we supplied
        assert.strictEqual(parts[2], comment, 'Comment part should match the supplied comment');

        // If we reach here, everything is fine
        done();
      } catch (e) {
        // Any assertion failure or unexpected error should fail the test
        done(e);
      }
    });
  });
});