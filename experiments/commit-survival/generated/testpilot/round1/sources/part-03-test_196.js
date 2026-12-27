let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.encryptedPrivateKeyToPem', function(done) {
        // Generate a small RSA key pair (fast for tests)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const password = 'testPassword';

        // Encrypt the private key to a PEM string (ENCRYPTED PRIVATE KEY)
        const pemOriginal = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);

        // Convert the PEM back to an ASN.1 EncryptedPrivateKeyInfo object
        const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(pemOriginal);

        // Re‑encode the ASN.1 object to PEM using the function under test
        const pemReencoded = node_forge.pki.encryptedPrivateKeyToPem(asn1Obj, 64);

        // Verify that the PEM has the correct header/footer
        assert(pemReencoded.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'), 'Missing PEM header');
        assert(pemReencoded.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'), 'Missing PEM footer');

        // Decode both PEM strings to their DER bodies and ensure they are identical
        const derOriginal = node_forge.pem.decode(pemOriginal)[0].body;
        const derReencoded = node_forge.pem.decode(pemReencoded)[0].body;
        assert.deepStrictEqual(derOriginal, derReencoded, 'DER bodies differ after re‑encoding');

        done();
    });
});