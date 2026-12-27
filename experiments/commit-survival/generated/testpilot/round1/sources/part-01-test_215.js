// test-node_forge-encrypt.js
const assert = require('assert');
const forge = require('node-forge');   // node_forge alias is not required

describe('test node_forge', function () {
  it('test forge.pki.encryptRsaPrivateKey', function (done) {
    // generate a small RSA key pair for speed in tests
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const privateKey = keypair.privateKey;
    const password = 'testPassword';

    // ---- Test default encryption (PKCS#8, modern) ----
    // Explicitly specify an algorithm – newer versions of node‑forge no longer
    // provide a default, so we use AES‑256‑CBC.
    const encryptedPem = forge.pki.encryptRsaPrivateKey(privateKey, password, {
      algorithm: 'aes256'          // modern PKCS#8 encryption
    });

    // Decrypt it back
    const decryptedKey = forge.pki.decryptRsaPrivateKey(encryptedPem, password);

    // Verify that the decrypted key matches the original
    assert.strictEqual(decryptedKey.n.toString(16), privateKey.n.toString(16));
    assert.strictEqual(decryptedKey.e.toString(16), privateKey.e.toString(16));
    assert.strictEqual(decryptedKey.d.toString(16), privateKey.d.toString(16));

    // ---- Test legacy encryption (PKCS#5 v1.5) ----
    // Legacy mode requires an explicit algorithm (DES‑CBC is the default for PKCS#5 v1.5).
    const encryptedLegacyPem = forge.pki.encryptRsaPrivateKey(privateKey, password, {
      legacy: true,
      algorithm: 'des-cbc'        // PKCS#5 v1.5 (legacy) encryption
    });

    const decryptedLegacyKey = forge.pki.decryptRsaPrivateKey(encryptedLegacyPem, password);

    // Verify that the decrypted legacy key matches the original
    assert.strictEqual(decryptedLegacyKey.n.toString(16), privateKey.n.toString(16));
    assert.strictEqual(decryptedLegacyKey.e.toString(16), privateKey.e.toString(16));
    assert.strictEqual(decryptedLegacyKey.d.toString(16), privateKey.d.toString(16));

    // All checks passed
    done();
  });
});