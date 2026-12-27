let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.privateKeyInfoToPem', function(done) {
    // Generate a small RSA key pair (synchronous)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the private key to an ASN.1 RSAPrivateKey object
    const rsaPrivateKeyAsn1 = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

    // Wrap the RSAPrivateKey ASN.1 object in a PKCS#8 PrivateKeyInfo
    const privateKeyInfo = node_forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);

    // Convert the PrivateKeyInfo to PEM format
    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfo);

    // Verify PEM header/footer
    assert.ok(pem.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM should start with BEGIN PRIVATE KEY');
    assert.ok(pem.includes('-----END PRIVATE KEY-----'), 'PEM should contain END PRIVATE KEY');

    // Parse the PEM back to a private key and compare a critical component (modulus)
    const parsedKey = node_forge.pki.privateKeyFromPem(pem);
    assert.strictEqual(
      parsedKey.n.toString(16),
      keypair.privateKey.n.toString(16),
      'The modulus of the parsed key should match the original key'
    );

    done();
  });
});