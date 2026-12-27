let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyFromPem', function(done) {
        const pki = node_forge.pki;

        // ---- 1. Successful conversion ----
        // generate a small RSA key pair (kept small for speed)
        const keypair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
        const pem = pki.privateKeyToPem(keypair.privateKey);

        // convert back from PEM
        const loadedKey = pki.privateKeyFromPem(pem);

        // compare the essential components
        assert.strictEqual(loadedKey.n.toString(16), keypair.privateKey.n.toString(16));
        assert.strictEqual(loadedKey.e.toString(16), keypair.privateKey.e.toString(16));

        // ---- 2. Encrypted PEM should throw ----
        const encryptedPem = pki.privateKeyToPem(keypair.privateKey, {
            cipher: 'AES-CBC',
            passphrase: 'secret'
        });
        assert.throws(
            () => pki.privateKeyFromPem(encryptedPem),
            /encrypted/
        );

        // ---- 3. Wrong PEM header type should throw ----
        // create a dummy certificate PEM (different header)
        const cert = pki.createCertificate();
        cert.publicKey = keypair.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        cert.setSubject([{ name: 'commonName', value: 'test' }]);
        cert.setIssuer([{ name: 'commonName', value: 'test' }]);
        cert.sign(keypair.privateKey);
        const certPem = pki.certificateToPem(cert);

        // Expect an error – the message should contain the PEM type (CERTIFICATE)
        const err = assert.throws(() => pki.privateKeyFromPem(certPem));
        assert.ok(
            err.message.includes('CERTIFICATE'),
            'Error message should contain the PEM type "CERTIFICATE"'
        );

        done();
    });
});