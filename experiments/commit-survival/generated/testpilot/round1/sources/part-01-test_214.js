let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.encryptRsaPrivateKey', function(done) {
    // generate a small RSA key pair for speed in tests
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const privateKey = keypair.privateKey;
    const password = 'testPassword';

    // ---- Test default encryption (PKCS#8, modern) ----
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(privateKey, password);
    // Decrypt it back
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, password);
    // Verify that the decrypted key matches the original
    assert.strictEqual(decryptedKey.n.toString(16), privateKey.n.toString(16));
    assert.strictEqual(decryptedKey.e.toString(16), privateKey.e.toString(16));
    assert.strictEqual(decryptedKey.d.toString(16), privateKey.d.toString(16));

    // ---- Test legacy encryption (PKCS#5 v1.5) ----
    const encryptedLegacyPem = node_forge.pki.encryptRsaPrivateKey(privateKey, password, {legacy: true});
    const decryptedLegacyKey = node_forge.pki.decryptRsaPrivateKey(encryptedLegacyPem, password);
    // Verify that the decrypted legacy key matches the original
    assert.strictEqual(decryptedLegacyKey.n.toString(16), privateKey.n.toString(16));
    assert.strictEqual(decryptedLegacyKey.e.toString(16), privateKey.e.toString(16));
    assert.strictEqual(decryptedLegacyKey.d.toString(16), privateKey.d.toString(16));

    // All checks passed
    done();
  });
});