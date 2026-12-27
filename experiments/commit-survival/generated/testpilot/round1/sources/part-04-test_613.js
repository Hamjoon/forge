let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs12.pkcs12FromAsn1', function(done) {
    // generate a small RSA key pair (512 bits for speed in tests)
    const keyPair = node_forge.pki.rsa.generateKeyPair(512);

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'test' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keyPair.privateKey);

    // create a PKCS#12 container with a friendlyName attribute
    const password = 'password';
    const p12 = node_forge.pkcs12.create(password, [
      {
        bagType: node_forge.pki.oids.pkcs8ShroudedKeyBag,
        bagAttributes: [{ name: 'friendlyName', value: 'test' }],
        key: keyPair.privateKey,
        cert: cert
      }
    ]);

    // encode to ASN.1 and then decode back using pkcs12FromAsn1
    const p12Asn1 = node_forge.pkcs12.toAsn1(p12);
    const parsed = node_forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);

    // retrieve bags by friendlyName and verify we got exactly one
    const bags = parsed.getBags({ friendlyName: 'test' });
    assert(bags.friendlyName, 'friendlyName bag should exist');
    assert.strictEqual(bags.friendlyName.length, 1, 'should have exactly one bag with friendlyName "test"');

    done();
  });
});