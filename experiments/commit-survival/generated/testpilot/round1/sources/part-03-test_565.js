let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it(' ');
            // Verify there are exactly three parts
            assert.strictEqual(parts.length, 3, 'OpenSSH string should have three space‑separated parts');
            // Verify the key type
            assert.strictEqual(parts[0], 'ssh-rsa', 'Key type should be ssh-rsa');
            // Verify the comment matches
            assert.strictEqual(parts[2], comment, 'Comment should match the provided comment');
            // Verify the base64 part is valid (non‑empty and decodable)
            const b64 = parts[1];
            assert.ok(b64.length > 0, 'Base64 part should not be empty');
            // Try decoding; it should not throw
            try {
                const decoded = Buffer.from(b64, 'base64');
                assert.ok(decoded.length > 0, 'Decoded key should have content');
            } catch (e) {
                assert.fail('Base64 part is not valid base64');
            }
            done();
        });
    });
});