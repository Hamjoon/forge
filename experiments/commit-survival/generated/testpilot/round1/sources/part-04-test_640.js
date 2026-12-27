let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.ssh.privateKeyToOpenSSH', function(done) {
        // Generate a small RSA key pair (kept small for speed in a unit test)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            // ----- Test without a passphrase -----
            let openSsh = node_forge.ssh.privateKeyToOpenSSH(keypair.privateKey);
            assert.strictEqual(typeof openSsh, 'string');
            assert.ok(
                openSsh.startsWith('-----BEGIN OPENSSH PRIVATE KEY-----'),
                'OpenSSH output should start with the proper header'
            );

            // ----- Test with a passphrase (encrypted output) -----
            const passphrase = 'testpass';
            let openSshEnc = node_forge.ssh.privateKeyToOpenSSH(keypair.privateKey, passphrase);
            assert.strictEqual(typeof openSshEnc, 'string');
            // Encrypted OpenSSH keys contain the bcrypt KDF identifier
            assert.ok(
                openSshEnc.includes('bcrypt'),
                'Encrypted OpenSSH key should contain the bcrypt KDF identifier'
            );

            // ----- Verify that the encrypted key can be decrypted back -----
            let recoveredKey = node_forge.ssh.privateKeyFromOpenSSH(openSshEnc, passphrase);
            // Compare the essential RSA parameters
            assert.strictEqual(
                recoveredKey.n.toString(16),
                keypair.privateKey.n.toString(16),
                'Modulus should match after decryption'
            );
            assert.strictEqual(
                recoveredKey.e,
                keypair.privateKey.e,
                'Public exponent should match after decryption'
            );

            done();
        });
    });
});