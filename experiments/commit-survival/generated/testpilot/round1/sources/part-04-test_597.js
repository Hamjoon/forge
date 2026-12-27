let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs7.messageFromPem', function(done) {
        const forge = node_forge;

        // ---------- 1. Valid PKCS#7 PEM ----------
        // generate a tiny RSA key pair
        const keys = forge.pki.rsa.generateKeyPair(512);
        // create a self‑signed certificate
        const cert = forge.pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        const attrs = [{ name: 'commonName', value: 'example.org' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keys.privateKey);
        // create a signed PKCS#7 message
        const p7 = forge.pkcs7.createSignedData();
        p7.content = forge.util.createBuffer('Hello world');
        p7.addCertificate(cert);
        p7.addSigner({
            key: keys.privateKey,
            certificate: cert,
            digestAlgorithm: forge.pki.oids.sha256
        });
        p7.sign();
        // convert to PEM
        const validPem = forge.pkcs7.messageToPem(p7);
        // use the function under test
        const msg = forge.pkcs7.messageFromPem(validPem);
        assert.ok(msg, 'Returned message should be truthy');
        // `msg.type` is the OID for the PKCS#7 content type.
        // Compare it against the OID for signedData instead of the string 'signedData'.
        assert.strictEqual(
            msg.type,
            forge.pki.oids.signedData,
            'Message type should be signedData (OID 1.2.840.113549.1.7.2)'
        );

        // ---------- 2. Wrong PEM header ----------
        const badHeaderPem = [
            '-----BEGIN CERTIFICATE-----',
            'AA==',
            '-----END CERTIFICATE-----'
        ].join('\n');
        assert.throws(
            () => forge.pkcs7.messageFromPem(badHeaderPem),
            err => err && err.headerType === 'CERTIFICATE',
            'Should throw with headerType "CERTIFICATE" for non‑PKCS7 PEM'
        );

        // ---------- 3. Encrypted PKCS#7 PEM ----------
        const encryptedPem = [
            '-----BEGIN PKCS7-----',
            'Proc-Type: 4,ENCRYPTED',
            'DEK-Info: DES-CBC,0123456789ABCDEF',
            '',
            'AA==',
            '-----END PKCS7-----'
        ].join('\n');
        assert.throws(
            () => forge.pkcs7.messageFromPem(encryptedPem),
            /encrypted/,
            'Should throw when PEM is encrypted'
        );

        done();
    });
});