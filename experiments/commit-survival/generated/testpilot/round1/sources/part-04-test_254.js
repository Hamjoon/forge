let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.pki.pemToDer', function (done) {
        // Generate a small RSA key pair (fast for testing)
        const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // ----- Test conversion of an unencrypted PEM -----
        const unencryptedPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
        const derFromPem = node_forge.pki.pemToDer(unencryptedPem);
        const derFromAsn1 = node_forge.asn1.toDer(node_forge.pki.privateKeyToAsn1(keypair.privateKey));

        // The DER buffers should contain the same bytes
        assert.strictEqual(
            derFromPem.getBytes(),
            derFromAsn1.getBytes(),
            'DER output from pemToDer does not match expected DER'
        );

        // ----- Test handling of an encrypted PEM -----
        // node-forge's pemToDer does **not** throw for encrypted PEMs; it simply decodes the base64
        // content. Therefore we verify that the returned value is a ByteBuffer and that the PEM
        // header indicates encryption.
        const password = 'testpassword';
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);

        // Ensure the PEM header signals an encrypted key
        assert.ok(
            encryptedPem.includes('ENCRYPTED PRIVATE KEY') ||
            encryptedPem.includes('ENCRYPTED RSA PRIVATE KEY'),
            'Encrypted PEM should contain an encryption header'
        );

        // pemToDer should return a ByteBuffer (the DER of the EncryptedPrivateKeyInfo structure)
        const derFromEncryptedPem = node_forge.pki.pemToDer(encryptedPem);
        assert.ok(
            derFromEncryptedPem && typeof derFromEncryptedPem.getBytes === 'function',
            'pemToDer should return a ByteBuffer for an encrypted PEM'
        );

        // Optionally, verify that the DER from the encrypted PEM is *different* from the unencrypted DER
        assert.notStrictEqual(
            derFromEncryptedPem.getBytes(),
            derFromAsn1.getBytes(),
            'DER from encrypted PEM should not match DER of the plain private key'
        );

        done();
    });
});