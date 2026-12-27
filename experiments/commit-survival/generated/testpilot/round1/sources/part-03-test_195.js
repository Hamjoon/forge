let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.encryptedPrivateKeyToPem', function(done) {
        // Generate a small RSA key pair (fast for a unit test)
        const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // Convert the private key to a PrivateKeyInfo ASN.1 object
        const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

        // Encrypt the PrivateKeyInfo – this yields an EncryptedPrivateKeyInfo ASN.1 object
        const password = 'testpassword';
        const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, {
            algorithm: 'aes256',
            count: 1,        // low iteration count for speed in tests
            saltSize: 8
        });

        // Use the function under test to obtain PEM
        const pem = node_forge.pki.encryptedPrivateKeyToPem(encryptedInfo, 64);

        // Verify PEM header/footer
        assert.ok(pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'), 'Missing PEM header');
        assert.ok(pem.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'), 'Missing PEM footer');

        // Decode the PEM back to ASN.1 and compare with the original DER bytes
        const decoded = node_forge.pem.decode(pem);
        assert.strictEqual(decoded.length, 1, 'PEM should decode to a single block');
        const block = decoded[0];
        assert.strictEqual(block.type, 'ENCRYPTED PRIVATE KEY', 'Incorrect PEM type');

        const derFromPem = block.body; // raw DER bytes from PEM
        const derOriginal = node_forge.asn1.toDer(encryptedInfo).getBytes();

        assert.strictEqual(derFromPem, derOriginal, 'DER bytes from PEM do not match original');

        done();
    });
});