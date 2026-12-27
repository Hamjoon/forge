let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.pemToDer', function(done) {
        // increase timeout for key generation on slower machines
        this.timeout(5000);
        // generate a small RSA key pair for testing
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);
            // PEM representation of the private key
            const pem = node_forge.pki.privateKeyToPem(keypair.privateKey);
            // DER obtained via the function under test
            const derFromPem = node_forge.pki.pemToDer(pem);
            // DER obtained by manual conversion
            const asn1 = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
            const derManual = node_forge.asn1.toDer(asn1);
            // compare the raw DER bytes
            assert.strictEqual(derFromPem.getBytes(), derManual.getBytes());
            done();
        });
    });
});