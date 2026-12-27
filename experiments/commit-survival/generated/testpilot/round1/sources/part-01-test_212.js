let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.encryptRsaPrivateKey', function(done) {
    // generate a small RSA key pair (fast for tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const password = 'testpassword';

    // ---------- PKCS#8 (default) ----------
    const pemPkcs8 = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
    const decryptedPkcs8 = node_forge.pki.decryptRsaPrivateKey(pemPkcs8, password);
    assert.ok(decryptedPkcs8, 'PKCS#8 decryption should succeed');
    assert.strictEqual(
      decryptedPkcs8.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Modulus should match after PKCS#8 round‑trip'
    );

    // ---------- Legacy AES‑128 (deterministic IV) ----------
    // Stub forge.random.getBytesSync to return a predictable IV
    const fixedIv = '\x01'.repeat(16); // 16 bytes of 0x01
    const originalRandom = node_forge.random.getBytesSync;
    node_forge.random.getBytesSync = function(len) {
      return fixedIv.slice(0, len);
    };

    const pemLegacy = node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      password,
      {legacy: true, algorithm: 'aes128'}
    );

    // Restore the original random function
    node_forge.random.getBytesSync = originalRandom;

    const decryptedLegacy = node_forge.pki.decryptRsaPrivateKey(pemLegacy, password);
    assert.ok(decryptedLegacy, 'Legacy decryption should succeed');
    assert.strictEqual(
      decryptedLegacy.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Modulus should match after legacy round‑trip'
    );

    done();
  });
});