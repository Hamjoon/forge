const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.pemToDer', function () {
  // PEM strings that will be used in the tests
  let plainPem;      // unencrypted PEM
  let encryptedPem;  // encrypted PEM

  // Generate a key pair once for the whole suite
  before(function () {
    // Generate a small RSA key pair (synchronous for test speed)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    // Encode the private key to an unencrypted PEM string
    plainPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    // Encode the same private key to an encrypted PEM string (AES-128-CBC)
    encryptedPem = node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      'test-password',
      { algorithm: 'aes128' } // default options are fine for the test
    );
  });

  it('should convert an unencrypted PEM to DER correctly', function () {
    // Call the function under test
    const derBuffer = node_forge.pki.pemToDer(plainPem);
    // The function returns a forge.util.ByteStringBuffer; get its raw bytes
    const derBytes = derBuffer.getBytes();

    // Decode the PEM ourselves and compare the body (which is the DER)
    const decoded = node_forge.pem.decode(plainPem)[0];
    const expectedDerBytes = decoded.body;

    assert.strictEqual(
      derBytes,
      expectedDerBytes,
      'The DER bytes returned by pemToDer should match the PEM body'
    );
  });

  it('should convert an encrypted PEM to DER correctly', function () {
    // Call the function under test with an encrypted PEM
    const derBuffer = node_forge.pki.pemToDer(encryptedPem);
    const derBytes = derBuffer.getBytes();

    // Decode the encrypted PEM ourselves and compare the body (which is the DER)
    const decoded = node_forge.pem.decode(encryptedPem)[0];
    const expectedDerBytes = decoded.body;

    assert.strictEqual(
      derBytes,
      expectedDerBytes,
      'The DER bytes returned by pemToDer should match the encrypted PEM body'
    );
  });
});
