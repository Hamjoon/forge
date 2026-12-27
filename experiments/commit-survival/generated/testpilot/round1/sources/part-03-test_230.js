let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.privateKeyInfoToPem', function(done) {
        // Generate a small RSA key pair (synchronous for test speed)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const privateKey = keypair.privateKey;

        // Convert the private key to an ASN.1 RSAPrivateKey object
        const rsaPrivateKeyAsn1 = node_forge.pki.privateKeyToAsn1(privateKey);

        // Wrap the RSAPrivateKey in a PKCS#8 PrivateKeyInfo structure
        const privateKeyInfo = node_forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);

        // Encode the PrivateKeyInfo to PEM
        const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfo);

        // 1. Verify PEM header/footer
        assert.ok(pem.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM should start with correct header');
        assert.ok(pem.trim().endsWith('-----END PRIVATE KEY-----'), 'PEM should end with correct footer');

        // 2. Decode the PEM back to ASN.1 and compare DER bytes
        const decoded = node_forge.pem.decode(pem);
        assert.strictEqual(decoded.length, 1, 'Should decode to a single PEM block');
        const decodedBlock = decoded[0];
        assert.strictEqual(decodedBlock.type, 'PRIVATE KEY', 'Decoded PEM block type should be PRIVATE KEY');

        // Original DER bytes
        const originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();

        // Compare the DER bodies
        assert.strictEqual(decodedBlock.body, originalDer, 'Decoded DER should match original DER');

        done();
    });
});