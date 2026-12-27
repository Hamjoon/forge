let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyInfoToPem', function(done) {
        // Generate a small RSA key pair (fast for testing)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        // Convert the private key to ASN.1 PrivateKeyInfo structure
        const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
        // Convert to PEM without maxline (default)
        const pemDefault = node_forge.pki.privateKeyInfoToPem(privateKeyInfo);
        // Basic sanity checks on the PEM format
        assert.ok(pemDefault.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM should start with BEGIN header');
        assert.ok(pemDefault.endsWith('-----END PRIVATE KEY-----\n'), 'PEM should end with END footer');
        // Convert to PEM with a custom maxline length (e.g., 64 characters)
        const maxLine = 64;
        const pemCustom = node_forge.pki.privateKeyInfoToPem(privateKeyInfo, maxLine);
        // Split into lines and verify each line (except the header/footer) does not exceed maxLine
        const lines = pemCustom.spl    })
})