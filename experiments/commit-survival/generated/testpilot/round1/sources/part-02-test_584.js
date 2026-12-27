let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.ssh.privateKeyToPutty', function(done) {
        // Generate a small RSA key pair (fast for a unit test)
        const keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // 1️⃣  No passphrase – should be unencrypted
        const ppkNoPass = node_forge.ssh.privateKeyToPutty(keyPair.privateKey, null, 'my-comment');
        assert.strictEqual(typeof ppkNoPass, 'string');
        assert.ok(ppkNoPass.includes('PuTTY-User-Key-File-2:'), 'Missing Putty header');
        assert.ok(ppkNoPass.includes('Encryption: none'), 'Encryption header should be "none"');
        assert.ok(ppkNoPass.includes('Comment: my-comment'), 'Comment not preserved');

        // 2️⃣  With passphrase – should be encrypted (default is AES‑256‑CBC)
        const ppkWithPass = node_forge.ssh.privateKeyToPutty(keyPair.privateKey, 'secret-pass', 'my-comment');
        assert.strictEqual(typeof ppkWithPass, 'string');
        assert.ok(ppkWithPass.includes('Encryption: aes256-cbc') || ppkWithPass.includes('Encryption: aes256-cbc'), 'Encryption header should indicate AES‑256‑CBC');
        assert.ok(ppkWithPass.includes('Comment: my-comment'), 'Comment not preserved with passphrase');

        done();
    });
});