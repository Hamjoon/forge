let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it(' ');
            // parts[0] should be the key type
            assert.strictEqual(parts[0], 'ssh-rsa', 'Key type should be ssh-rsa');
            // parts[2] should be the comment we passed
            assert.strictEqual(parts[2], comment, 'Comment should be preserved');
            // parts[1] should be a non‑empty base64 string
            assert.ok(parts[1].length > 0, 'Base64 payload should not be empty');

            // -----------------------------------------------------------------
            // 2. Decode the base64 payload and perform a minimal sanity check.
            //    The decoded data must start with the string "ssh-rsa".
            // -----------------------------------------------------------------
            const decoded = node_forge.util.decode64(parts[1]);
            assert.ok(decoded.startsWith('ssh-rsa'), 'Decoded payload should start with "ssh-rsa"');

            // -----------------------------------------------------------------
            // 3. Ensure that the comment does not affect the base64 payload.
            //    Calling the function without a comment must produce the same
            //    base64 string.
            // -----------------------------------------------------------------
            const resultNoComment = node_forge.ssh.publicKeyToOpenSSH(key);
            const b64NoComment = resultNoComment.spl})