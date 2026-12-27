let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.wrapRsaPrivateKey', function (done) {
    // Generate a small RSA key pair (synchronous)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // First get a PKCS#1 PEM (BEGIN RSA PRIVATE KEY)
    const pkcs1Pem = forge.pki.privateKeyToPem(keypair.privateKey);

    // Wrap the RSA private key PEM into a PKCS#8 PEM string
    const wrappedPem = forge.pki.wrapRsaPrivateKey(pkcs1Pem);

    // Verify that the result is a PEM string with the expected header
    assert.strictEqual(typeof wrappedPem, 'string');
    assert.ok(wrappedPem.startsWith('-----BEGIN PRIVATE KEY-----'));

    // Parse the PEM back into a private key object
    const parsedKey = forge.pki.privateKeyFromPem(wrappedPem);

    // Ensure the parsed key matches the original (modulus and public exponent)
    assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16));
    assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16));

    done();
  });
});