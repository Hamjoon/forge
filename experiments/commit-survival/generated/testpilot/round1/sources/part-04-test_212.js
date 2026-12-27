let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyToPem', function(done) {
        // generate a small RSA key pair (synchronous)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const publicKey = keypair.publicKey;

        // 1. Default PEM output should have proper header/footer
        const pem = node_forge.pki.publicKeyToPem(publicKey);
        assert(pem.startsWith('-----BEGIN PUBLIC KEY-----\n'), 'PEM should start with header');
        assert(pem.includes('-----END PUBLIC KEY-----'), 'PEM should contain footer');

        // 2. Verify that the body is base64‑encoded (contains only base64 chars and newlines)
        const bodyLines = pem.spl    })
})