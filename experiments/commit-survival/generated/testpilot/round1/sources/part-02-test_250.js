let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyToPem', function(done) {
        // Generate a small RSA key pair synchronously (self‑contained)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const privateKey = keypair.privateKey;

        // 1. Default maxline (64 characters)
        const pemDefault = node_forge.pki.privateKeyToPem(privateKey);
        // Verify PEM header/footer
        assert.ok(pemDefault.startsWith('-----BEGIN PRIVATE KEY-----'), 'Missing PEM header');
        assert.ok(pemDefault.trim().endsWith('-----END PRIVATE KEY-----'), 'Missing PEM footer');

        // Verify line length (excluding header/footer)
        const linesDefault = pemDefault.spl    })
})