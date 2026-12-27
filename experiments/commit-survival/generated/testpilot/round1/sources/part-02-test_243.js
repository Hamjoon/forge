let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateToAsn1', function(done) {
    // Generate a small RSA key pair (synchronous for the test)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 minute ago
    cert.validity.notAfter  = new Date(now.getTime() + 365*24*60*60*1000); // +1 year
    const attrs = [{
      name: 'commonName',
      value: 'example.org'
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
      value: 'Test Corp'
    }, {
      shortName: 'OU',
      value: 'Test Unit'
    }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    // Add a basic extension so the cert is a bit more realistic
    cert.setExtensions([{
      name: 'basicConstraints',
      cA: false
    }, {
      name: 'keyUsage',
      digitalSignature: true,
      keyEncipherment: true
    }]);

    // Self‑sign the certificate
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // Convert the certificate to ASN.1
    const asn1Cert = node_forge.pki.certificateToAsn1(cert);
    // Convert back to a Forge certificate object
    const roundTripCert = node_forge.pki.certificateFromAsn1(asn1Cert);

    // Helper to strip Forge‑specific extra fields (e.g. valueTagClass)
    const normalizeAttrs = (attrs) => attrs.map(a => ({
      name: a.name,
      shortName: a.shortName,
      type: a.type,
      value: a.value
    }));

    // Verify that the round‑tripped certificate matches the original
    assert.strictEqual(roundTripCert.serialNumber, cert.serialNumber, 'serialNumber should match');
    assert.deepStrictEqual(
      normalizeAttrs(roundTripCert.subject.attributes),
      normalizeAttrs(cert.subject.attributes),
      'subject attributes should match'
    );
    assert.deepStrictEqual(
      normalizeAttrs(roundTripCert.issuer.attributes),
      normalizeAttrs(cert.issuer.attributes),
      'issuer attributes should match'
    );
    assert.strictEqual(roundTripCert.validity.notBefore.getTime(), cert.validity.notBefore.getTime(), 'notBefore should match');
    assert.strictEqual(roundTripCert.validity.notAfter.getTime(), cert.validity.notAfter.getTime(), 'notAfter should match');
    assert.strictEqual(roundTripCert.signatureOid, cert.signatureOid, 'signature OID should match');
    assert.strictEqual(roundTripCert.signature, cert.signature, 'signature bytes should match');

    done();
  });
});