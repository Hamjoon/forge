let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.wrapRsaPrivateKey', function(done) {
        // Generate a small RSA key pair (synchronous)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        // Wrap the RSA private key into a PKCS#8 PEM string
        const wrappedPem = node_forge.pki.wrapRsaPrivateKey(keypair.privateKey);
        // Verify that the result is a PEM string with the expected header
        assert.strictEqual(typeof wrappedPem, 'string');
        assert.ok(wrappedPem.startsWith('-----BEGIN PRIVATE KEY-----'));
        // Parse the PEM back into a private key object
        const parsedKey = node_forge.pki.privateKeyFromPem(wrappedPem);
        // Ensure the parsed key matches the original (modulus and public exponent)
        assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16));
        assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16));
        done();
    });
});