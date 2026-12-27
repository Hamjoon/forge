let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs7.createEnvelopedData', function(done) {
    // ----- generate a self‑signed certificate -----
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = now;
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year
    const attrs = [{
      name: 'commonName',
      value: 'Test User'
    }, {
      name: 'countryName',
      value: 'US'
    }, {
      shortName: 'ST',
      value: 'California'
    }, {
      name: 'localityName',
      value: 'San Francisco'
    }, {
      name: 'organizationName',
      value: 'Test Org'
    }, {
      shortName: 'OU',
      value: 'Test Unit'
    }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.publicKey = keys.publicKey;
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // ----- create enveloped data, add recipient, set content, encrypt -----
    const p7 = node_forge.pkcs7.createEnvelopedData();
    p7.addRecipient(cert);
    const originalMessage = 'Hello, world!';
    p7.content = node_forge.util.createBuffer(originalMessage);
    p7.encrypt(); // uses default AES‑256‑CBC

    // ----- serialize the PKCS#7 message and parse it back -----
    const der = node_forge.asn1.toDer(p7.toAsn1()).getBytes();
    const p7msg = node_forge.pkcs7.messageFromAsn1(node_forge.asn1.fromDer(der));

    // ----- locate the recipient entry and decrypt -----
    const recipient = p7msg.findRecipient(cert);
    assert.ok(recipient, 'Recipient should be found');

    p7msg.decrypt(recipient, keys.privateKey);

    // ----- verify that the decrypted content matches the original -----
    const decrypted = p7msg.content.toString();
    assert.strictEqual(decrypted, originalMessage, 'Decrypted content should equal original');

    done();
  });
});