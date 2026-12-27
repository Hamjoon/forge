let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.ssh.privateKeyToOpenSSH', function(done) {
        try {
            // generate a small RSA key pair (fast for a unit test)
            const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
            const privateKey = keypair.privateKey;

            // ---------- case 1: no passphrase ----------
            const pemFromFn = node_forge.ssh.privateKeyToOpenSSH(privateKey);
            const pemDirect   = node_forge.pki.privateKeyToPem(privateKey);
            assert.strictEqual(pemFromFn, pemDirect, 'PEM output should match when no passphrase is supplied');

            // ---------- case 2: with passphrase ----------
            const passphrase = 'test-passphrase';
            const encryptedPem = node_forge.ssh.privateKeyToOpenSSH(privateKey, passphrase);
            // Decrypt the PEM we just got and compare the key material
            const decryptedKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, passphrase);
            // Ensure decryption succeeded
            assert.ok(decryptedKey, 'Decrypted key should be truthy');
            // Compare the essential RSA parameters
            assert.strictEqual(
                decryptedKey.n.toString(16),
                privateKey.n.toString(16),
                'Modulus (n) should be identical after encryption/decryption'
            );
            assert.strictEqual(
                decryptedKey.e.toString(16),
                privateKey.e.toString(16),
                'Public exponent (e) should be identical after encryption/decryption'
            );
            assert.strictEqual(
                decryptedKey.d.toString(16),
                privateKey.d.toString(16),
                'Private exponent (d) should be identical after encryption/decryption'
            );

            done();
        } catch (err) {
            done(err);
        }
    });
});