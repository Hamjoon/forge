let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyFromPem', function(done) {
        const pki = node_forge.pki;
        // generate a small RSA key pair for the test
        pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);
            // convert the private key to PEM
            const pem = pki.privateKeyToPem(keypair.privateKey);
            // parse the PEM back to a Forge private key object
            const parsedKey = pki.privateKeyFromPem(pem);
            // convert the parsed key back to PEM and compare
            const pemRoundTrip = pki.privateKeyToPem(parsedKey);
            assert.strictEqual(pem, pemRoundTrip, 'PEM round‑trip should be identical');
            // also verify that a critical component (modulus) matches
            assert.strictEqual(
                keypair.privateKey.n.toString(16),
                parsedKey.n.toString(16),
                'Modulus should be identical after parsing PEM'
            );
            done();
        });
    });
});