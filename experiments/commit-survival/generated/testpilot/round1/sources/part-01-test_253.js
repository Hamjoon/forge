let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.privateKeyFromAsn1', function(done) {
        // Generate an Ed25519 key pair (synchronous version)
        let keypair = node_forge.pki.ed25519.generateKeyPair();
        let originalPrivateKey = keypair.privateKey; // Uint8Array

        // Encode the private key to ASN.1
        let asn1Obj = node_forge.pki.ed25519.privateKeyToAsn1(originalPrivateKey);

        // Decode the ASN.1 back to a private key
        let decodedPrivateKey = node_forge.pki.ed25519.privateKeyFromAsn1(asn1Obj);

        // Verify that the decoded key matches the original
        assert.deepStrictEqual(decodedPrivateKey, originalPrivateKey);
        done();
    });
});