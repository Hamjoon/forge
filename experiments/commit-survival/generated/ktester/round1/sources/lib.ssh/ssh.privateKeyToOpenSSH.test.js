const assert = require('assert');
const node_forge = require('node-forge');

describe('ssh.privateKeyToOpenSSH', function () {
  let privateKey; // will hold the generated RSA private key object

  // Generate a tiny RSA key (512‑bit) once for all tests.
  before(function () {
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512 });
    privateKey = keypair.privateKey;
  });

  after(function () {
    // Cleanup reference
    privateKey = null;
  });

  it('should return an unencrypted PEM when no passphrase is supplied', function () {
    const result = node_forge.ssh.privateKeyToOpenSSH(privateKey);
    const expected = node_forge.pki.privateKeyToPem(privateKey);
    assert.strictEqual(result, expected);
  });

  it('should return a legacy encrypted PEM when a passphrase is supplied', function () {
    const passphrase = 'test-passphrase';
    const result = node_forge.ssh.privateKeyToOpenSSH(privateKey, passphrase);

    // Ensure the PEM header indicates encryption
    assert.ok(
      result.includes('ENCRYPTED'),
      'Encrypted PEM should contain "ENCRYPTED" header'
    );

    // Decrypt the generated PEM and verify it matches the original key
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(result, passphrase);
    assert.ok(decryptedKey, 'Decrypted key should be obtainable with the passphrase');

    // Compare the essential components of the RSA key (modulus and public exponent)
    assert.strictEqual(
      decryptedKey.n.toString(16),
      privateKey.n.toString(16),
      'Modulus should match the original key'
    );
    assert.strictEqual(
      decryptedKey.e.toString(16),
      privateKey.e.toString(16),
      'Public exponent should match the original key'
    );
  });
});
