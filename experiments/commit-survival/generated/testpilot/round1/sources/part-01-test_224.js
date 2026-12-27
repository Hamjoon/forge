let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyToRSAPublicKeyPem', function(done) {
        // Generate a small RSA key pair (fast for tests)
        const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // ----- Default maxline (64) -----
        const pemDefault = node_forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey);
        // Verify PEM header/footer
        assert.ok(pemDefault.startsWith('-----BEGIN RSA PUBLIC KEY-----\n'), 'Missing PEM header');
        assert.ok(pemDefault.endsWith('-----END RSA PUBLIC KEY-----\n'), 'Missing PEM footer');

        // Split into lines and check line length (excluding header/footer)
        const linesDefault = pemDefault.spl    })
})