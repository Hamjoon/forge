let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateFromAsn1', function(done) {
    // Shortcut to the pki namespace
    const pki = node_forge.pki;

    // Generate a small RSA keypair (fast for tests)
    const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a simple self‑signed certificate
    const cert = pki.createCertificate();
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = now;
    const later = new Date(now);
    later.setFullYear(later.getFullYear() + 1);
    cert.validity.notAfter = later;
    cert.publicKey = keys.publicKey;
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs); // self‑signed
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // Convert the certificate to ASN.1 and back again
    const asn1Cert = pki.certificateToAsn1(cert);
    const certFromAsn1 = pki.certificateFromAsn1(asn1Cert);

    // Verify that the round‑trip preserved the important fields
    assert.strictEqual(certFromAsn1.serialNumber, cert.serialNumber,
      'serialNumber should match');

    // Helper to compare attribute objects while ignoring extra internal fields
    const simplifyAttrs = (attrs) =>
      attrs.map(a => ({
        name: a.name,
        shortName: a.shortName,
        type: a.type,
        value: a.value
      }));

    assert.deepStrictEqual(
      simplifyAttrs(certFromAsn1.subject.attributes),
      simplifyAttrs(cert.subject.attributes),
      'subject should match'
    );

    assert.deepStrictEqual(
      simplifyAttrs(certFromAsn1.issuer.attributes),
      simplifyAttrs(cert.issuer.attributes),
      'issuer should match'
    );

    assert.strictEqual(
      certFromAsn1.validity.notBefore.getTime(),
      cert.validity.notBefore.getTime(),
      'notBefore should match'
    );
    assert.strictEqual(
      certFromAsn1.validity.notAfter.getTime(),
      cert.validity.notAfter.getTime(),
      'notAfter should match'
    );

    // Public key comparison (modulus and exponent for RSA)
    const origKey = cert.publicKey;
    const roundTripKey = certFromAsn1.publicKey;
    assert.strictEqual(
      roundTripKey.n.toString(16),
      origKey.n.toString(16),
      'RSA modulus should match'
    );
    assert.strictEqual(
      roundTripKey.e.toString(16),
      origKey.e.toString(16),
      'RSA exponent should match'
    );

    done();
  });
});