let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.decryptRsaPrivateKey', function(done) {
        // generate a small RSA key pair for quick testing
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // ---------- Unencrypted PEM ----------
        const unencPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
        const decUnenc = node_forge.pki.decryptRsaPrivateKey(unencPem, '');
        // compare key parameters (modulus and private exponent)
        assert.strictEqual(decUnenc.n.toString(16), keypair.privateKey.n.toString(16));
        assert.strictEqual(decUnenc.d.toString(16), keypair.privateKey.d.toString(16));

        // ---------- Encrypted PEM ----------
        const password = 'correcthorsebatterystaple';
        const encPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
        const decEnc = node_forge.pki.decryptRsaPrivateKey(encPem, password);
        // ensure the decrypted key matches the original
        assert.strictEqual(decEnc.n.toString(16), keypair.privateKey.n.toString(16));
        assert.strictEqual(decEnc.d.toString(16), keypair.privateKey.d.toString(16));

        // ---------- Wrong password should yield null ----------
        const decWrong = node_forge.pki.decryptRsaPrivateKey(encPem, 'wrongpassword');
        assert.strictEqual(decWrong, null);

        done();
    });
});