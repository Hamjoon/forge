let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.rsa.generateKeyPair', function(done) {
        // RSA key generation can be slow; give it a larger timeout.
        this.timeout(15000);

        // Generate a small key pair (512 bits) for speed in a test environment.
        node_forge.pki.rsa.generateKeyPair(512, 0x10001, {}, function(err, keypair) {
            // No error should be returned.
            assert.ifError(err);

            // The keypair object and its components must exist.
            assert(keypair, 'keypair should be defined');
            assert(keypair.privateKey, 'privateKey should be defined');
            assert(keypair.publicKey, 'publicKey should be defined');

            // Simple sanity check: encrypt with the public key and decrypt with the private key.
            const plaintext = 'unit-test-message';
            const encrypted = keypair.publicKey.encrypt(plaintext);
            const decrypted = keypair.privateKey.decrypt(encrypted);

            // The decrypted text must match the original plaintext.
            assert.strictEqual(decrypted, plaintext, 'decrypted text should match original');

            done();
        });
    });
});