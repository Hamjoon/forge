let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.rsa.setPublicKey', function(done) {
        // Generate a small RSA key pair (synchronous generation is not provided,
        // so we use the asynchronous API and finish the test in the callback).
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            const originalPublic = keypair.publicKey;
            const privateKey = keypair.privateKey;

            // Extract modulus (n) and exponent (e) from the original public key.
            const n = originalPublic.n;
            const e = originalPublic.e;

            // Re‑create a public key from n and e using setPublicKey.
            const recreatedPublic = node_forge.pki.rsa.setPublicKey(n, e);

            // Verify that the recreated key has the same components.
            assert(recreatedPublic.n.equals(n), 'Recreated modulus should match original');
            assert(recreatedPublic.e.equals(e), 'Recreated exponent should match original');

            // Test that the recreated public key works for encryption/decryption.
            const plaintext = 'Hello, RSA!';
            // Use OAEP padding (randomized, but decryption will recover the original text).
            const encrypted = recreatedPublic.encrypt(plaintext, 'RSA-OAEP');
            const decrypted = privateKey.decrypt(encrypted, 'RSA-OAEP');

            assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original');

            done();
        });
    });
});