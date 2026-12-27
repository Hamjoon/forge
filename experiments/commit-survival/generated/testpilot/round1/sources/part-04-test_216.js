let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.publicKeyToPem', function(done) {
    // Generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const publicKey = keys.publicKey;

    // 1. Convert the public key to PEM (default maxline)
    const pem = node_forge.pki.publicKeyToPem(publicKey);
    // Verify PEM header/footer are present
    assert.ok(pem.startsWith('-----BEGIN PUBLIC KEY-----'), 'PEM should start with header');
    assert.ok(pem.trim().endsWith('-----END PUBLIC KEY-----'), 'PEM should end with footer');

    // 2. Convert the PEM back to a Forge public key and compare key material
    const parsedKey = node_forge.pki.publicKeyFromPem(pem);
    // Compare modulus (n) and exponent (e) as hex strings
    assert.strictEqual(publicKey.n.toString(16), parsedKey.n.toString(16), 'Modulus should match');
    assert.strictEqual(publicKey.e.toString(16), parsedKey.e.toString(16), 'Exponent should match');

    // 3. Test the maxline option – ensure no line exceeds the specified length
    const maxLine = 64;
    const pemWithMax = node_forge.pki.publicKeyToPem(publicKey, maxLine);
    // Split into lines, filter out empty lines and the PEM delimiters
    const bodyLines = pemWithMax.spl    })
})