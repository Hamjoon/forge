let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.pemToDer', function(done) {
        // Generate a small RSA key pair (fast for testing)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // ----- Test conversion of an unencrypted PEM -----
        const unencryptedPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
        const derFromPem = node_forge.pki.pemToDer(unencryptedPem);
        const derFromAsn1 = node_forge.asn1.toDer(node_forge.pki.privateKeyToAsn1(keypair.privateKey));

        // The DER buffers should contain the same bytes
        assert.strictEqual(derFromPem.getBytes(), derFromAsn1.getBytes(),
            'DER output from pemToDer does not match expected DER');

        // ----- Test that an encrypted PEM throws the expected error -----
        const password = 'testpassword';
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
        assert.throws(
            () => node_forge.pki.pemToDer(encryptedPem),
            /Could not convert PEM to DER; PEM is encrypted\./,
            'pemToDer should throw when given an encrypted PEM'
        );

        done();
    });
});