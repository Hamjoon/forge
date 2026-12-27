let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs12.pkcs12FromAsn1', function(done) {
    const forge = node_forge;

    // generate a small RSA key pair (512 bits is enough for a fast test)
    const keys = forge.pki.rsa.generateKeyPair(512);

    // create a self‑signed certificate
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, forge.md.sha256.create());

    // create a PKCS#12 container with a friendly name
    const password = 'testpassword';
    const p12 = forge.pkcs12.create({
      password: password,
      friendlyName: 'mycert',
      cert: cert,
      key: keys.privateKey
    });

    // encode the PKCS#12 to ASN.1
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(p12, password);

    // decode the ASN.1 back to a PKCS#12 object
    const parsed = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);

    // retrieve the bag by friendlyName and verify the certificate
    const bags = parsed.getBags({ friendlyName: 'mycert' });
    assert.ok(bags.friendlyName, 'friendlyName bag should exist');
    assert.ok(bags.friendlyName.length > 0, 'friendlyName bag should contain at least one entry');

    const parsedCert = bags.friendlyName[0].cert;
    assert.ok(parsedCert, 'parsed certificate should be present');
    assert.strictEqual(parsedCert.serialNumber, cert.serialNumber, 'certificate serial numbers should match');

    done();
  });
});