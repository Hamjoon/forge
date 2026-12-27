let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyToPem', function(done) {
        // Generate a small RSA key pair (synchronous, no external resources)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const publicKey = keypair.publicKey;

        // 1️⃣ Default PEM output
        const pemDefault = node_forge.pki.publicKeyToPem(publicKey);
        // PEM should start and end with the proper delimiters
        assert.ok(pemDefault.startsWith('-----BEGIN PUBLIC KEY-----\n'), 'PEM should start with BEGIN delimiter');
        assert.ok(pemDefault.endsWith('-----END PUBLIC KEY-----\n'), 'PEM should end with END delimiter');

        // All interior lines (except the first and last) should be <= 64 characters
        const linesDefault = pemDefault.spl    })
})