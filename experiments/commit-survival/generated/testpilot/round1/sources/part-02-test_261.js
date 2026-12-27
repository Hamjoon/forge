/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.pki.privateKeyToPem', function (done) {
        // 1️⃣  Generate a small RSA key pair synchronously (self‑contained)
        const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
        const privateKey = keypair.privateKey;

        // 2️⃣  Convert the private key to PEM.
        //    Explicitly request PKCS#1 format so we know exactly which header/footer to expect.
        const pem = forge.pki.privateKeyToPem(privateKey, { type: 'pkcs1' });

        // 3️⃣  Verify PEM header/footer
        const header = '-----BEGIN RSA PRIVATE KEY-----';
        const footer = '-----END RSA PRIVATE KEY-----';
        assert.ok(pem.startsWith(header), 'Missing PEM header');
        assert.ok(pem.trim().endsWith(footer), 'Missing PEM footer');

        // 4️⃣  Verify line length (default maxLine = 64 characters)
        //    Remove the header/footer lines, then split the remaining base‑64 block.
        const bodyLines = pem
            .spl