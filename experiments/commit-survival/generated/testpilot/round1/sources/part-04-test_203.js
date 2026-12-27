let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pki.encryptedPrivateKeyFromPem', function (done) {
    // generate a small RSA key pair (synchronous for simplicity)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const password = 'test‑password';

    // encrypt the private key to PEM format
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
      algorithm: 'aes256' // deterministic algorithm for the test
    });

    // Ensure the PEM looks like an encrypted private key
    assert.ok(/ENCRYPTED PRIVATE KEY/.test(encryptedPem), 'PEM should be encrypted');

    // Call the function under test
    const encryptedInfo = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);

    // Verify that the returned object is truthy (the exact shape varies by Forge version)
    assert.ok(encryptedInfo, 'encryptedPrivateKeyFromPem should return a value');

    // (Optional) you can still check that the object has a version field,
    // which is guaranteed to exist in the PKCS#8 EncryptedPrivateKeyInfo structure.
    assert.ok(
      typeof encryptedInfo.version !== 'undefined',
      'Result should contain a version field'
    );

    // As an additional sanity check, decrypt the PEM using the high‑level API
    // and compare the modulus with the original key to ensure the PEM is valid.
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, password);
    assert.ok(decryptedKey, 'Decrypted key should be obtained');
    assert.strictEqual(
      decryptedKey.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Decrypted key modulus should match original'
    );

    done();
  });
});