let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyFromPem', function(done) {
        // ----- SUCCESS CASE -------------------------------------------------
        const pem = `-----BEGIN PUBLIC KEY-----
MFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBAL6V6wX6Z1GDZCBoBPXaGNsq4CPGK/cV
9nuSUXwxLBzME2YkdE+5EYXPLkZX31lrT7xvFeoJEB6Digw1VE3D6Z0CAwEAAQ==
-----END PUBLIC KEY-----`;

        // Convert PEM → Forge public key → PEM and ensure round‑trip equality
        const pubKey = node_forge.pki.publicKeyFromPem(pem);
        const pemBack = node_forge.pki.publicKeyToPem(pubKey)
            .replace(/\r\n/g, '\n')
            .trim();
        const pemOrig = pem.replace(/\r\n/g, '\n').trim();
        assert.strictEqual(pemBack, pemOrig, 'PEM round‑trip should be identical');

        // ----- ERROR CASE: WRONG HEADER TYPE --------------------------------
        const privatePem = `-----BEGIN RSA PRIVATE KEY-----
AA==
-----END RSA PRIVATE KEY-----`;

        assert.throws(() => {
            node_forge.pki.publicKeyFromPem(privatePem);
        }, err => err && err.headerType === 'RSA PRIVATE KEY',
            'Should throw with headerType set to RSA PRIVATE KEY');

        // ----- ERROR CASE: ENCRYPTED PEM ------------------------------------
        const encryptedPem = `-----BEGIN PUBLIC KEY-----
Proc-Type: 4,ENCRYPTED
DEK-Info: DES-EDE3-CBC,0123456789ABCDEF
AA==
-----END PUBLIC KEY-----`;

        // node‑forge throws an error whose message contains “Encrypted”.
        // Use a case‑insensitive regex to match it.
        assert.throws(() => {
            node_forge.pki.publicKeyFromPem(encryptedPem);
        }, /encrypted/i,
            'Should throw an error indicating the PEM is encrypted');

        done();
    });
});