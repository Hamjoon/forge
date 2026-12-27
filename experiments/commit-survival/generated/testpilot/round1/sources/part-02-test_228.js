let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateFromAsn1', function(done) {
    // generate a small RSA key pair (synchronous)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.version = 0;
    cert.serialNumber = '01';
    cert.publicKey = keys.publicKey;
    cert.privateKey = keys.privateKey; // not used by forge but handy

    // Ensure we work with second‑precision dates (ASN.1 loses ms)
    const now = new Date();
    now.setMilliseconds(0);                     // <‑‑ strip ms
    cert.validity.notBefore = new Date(now.getTime() - 1000); // 1 s ago
    cert.validity.notAfter  = new Date(now.getTime() + 365*24*60*60*1000); // +1 yr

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
      value: 'Test Org'
    }, {
      shortName: 'OU',
      value: 'Test Unit'
    }];

    cert.setSubject(attrs);
    cert.setIssuer(attrs); // self‑signed

    // add a basicConstraints extension (required for many browsers)
    cert.setExtensions([{
      name: 'basicConstraints',
      cA: true
    }]);

    // self‑sign certificate
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // Convert to ASN.1 and back using the function under test
    const asn1 = node_forge.pki.certificateToAsn1(cert);
    const parsed = node_forge.pki.certificateFromAsn1(asn1, true);

    // Verify that key fields survived the round‑trip
    assert.strictEqual(parsed.serialNumber, cert.serialNumber, 'serialNumber should match');
    assert.strictEqual(parsed.version, cert.version, 'version should match');
    assert.strictEqual(parsed.signatureOid, cert.signatureOid, 'signature OID should match');
    assert.deepStrictEqual(parsed.validity.notBefore.getTime(), cert.validity.notBefore.getTime(),
      'notBefore should match');
    assert.deepStrictEqual(parsed.validity.notAfter.getTime(), cert.validity.notAfter.getTime(),
      'notAfter should match');

    // Subject and issuer attributes should be identical
    const subjectAttrs = parsed.subject.attributes.map(a => a.value);
    const issuerAttrs  = parsed.issuer.attributes.map(a => a.value);
    const originalVals = attrs.map(a => a.value);
    assert.deepStrictEqual(subjectAttrs, originalVals, 'subject attributes should match');
    assert.deepStrictEqual(issuerAttrs, originalVals, 'issuer attributes should match');

    // Public key modulus should be the same
    assert.strictEqual(parsed.publicKey.n.toString(16), keys.publicKey.n.toString(16),
      'public key modulus should match');

    // Signature should be preserved
    assert.strictEqual(parsed.signature, cert.signature, 'signature bytes should match');

    // When computeHash is true, a digest object should be attached
    assert.ok(parsed.md, 'md (message digest) should be present when computeHash is true');

    done();
  });
});