let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs7.messageToPem', function(done) {
    // ----- generate a key pair and self‑signed certificate -----
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000);
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // ----- create a signed PKCS#7 message -----
    const p7 = node_forge.pkcs7.createSignedData();
    p7.content = node_forge.util.createBuffer('Test content for PKCS7');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256
    });
    p7.sign();

    // ----- convert to PEM (default line length) -----
    const pemDefault = node_forge.pkcs7.messageToPem(p7);
    // Verify PEM header/footer
    assert.ok(pemDefault.startsWith('-----BEGIN PKCS7-----'), 'PEM should start with correct header');
    assert.ok(pemDefault.endsWith('-----END PKCS7-----\n'), 'PEM should end with correct footer');

    // Decode PEM and ensure it is a PKCS7 object
    const decoded = node_forge.pem.decode(pemDefault);
    assert.strictEqual(decoded.length, 1, 'Should decode to a single PEM block');
    assert.strictEqual(decoded[0].type, 'PKCS7', 'Decoded PEM type should be PKCS7');

    // ----- convert to PEM with a custom max line length (e.g., 64) -----
    const maxLine = 64;
    const pemCustom = node_forge.pkcs7.messageToPem(p7, maxLine);
    const lines = pemCustom.spl    })
})