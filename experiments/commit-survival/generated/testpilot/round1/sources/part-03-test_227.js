let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyInfoToPem', function(done) {
        // generate a small RSA key pair (synchronous style using a callback)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            // Convert the private key to a PrivateKeyInfo ASN.1 object
            const privateKeyInfoAsn1 = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

            // Encode with a deliberately small maxline to test line‑wrapping
            const maxline = 10;
            const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1, maxline);

            // Basic PEM format checks
            assert.ok(pem.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM should start with proper header');
            assert.ok(pem.trim().endsWith('-----END PRIVATE KEY-----'), 'PEM should end with proper footer');

            // Verify that each line (except header/footer) does not exceed maxline characters
            const lines = pem.spl})    })
})