let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificateFromAsn1', function (done) {
    // Generate a small RSA key pair (512 bits is enough for a quick test)
    const keys = node_forge.pki.rsa.generateKeyPair(512);

    // Build a minimal self‑signed X.509 certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';

    // Ensure we work with second‑precision dates because ASN.1 time fields
    // (UTCTime/GeneralizedTime) do not store milliseconds.
    const now = new Date();
    now.setMilliseconds(0);                     // <-- strip ms
    const notBefore = new Date(now.getTime() - 60 * 1000); // 1 minute ago
    const notAfter  = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour later
    notBefore.setMilliseconds(0);               // <-- strip ms (defensive)
    notAfter.setMilliseconds(0);                // <-- strip ms (defensive)

    cert.validity.notBefore = notBefore;
    cert.validity.notAfter  = notAfter;

    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.setExtensions([{
      name: 'basicConstraints',
      cA: false
    }]);

    // Self‑sign the certificate
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // Convert the certificate to ASN.1 and back using the function under test
    const asn1 = node_forge.pki.certificateToAsn1(cert);
    const parsed = node_forge.pki.certificateFromAsn1(asn1, true); // computeHash = true

    // Verify that the parsed certificate matches the original
    assert.strictEqual(parsed.serialNumber, cert.serialNumber, 'serialNumber');
    assert.strictEqual(
      parsed.validity.notBefore.getTime(),
      cert.validity.notBefore.getTime(),
      'notBefore'
    );
    assert.strictEqual(
      parsed.validity.notAfter.getTime(),
      cert.validity.notAfter.getTime(),
      'notAfter'
    );
    assert.strictEqual(
      parsed.issuer.getField('CN').value,
      'example.org',
      'issuer CN'
    );
    assert.strictEqual(
      parsed.subject.getField('CN').value,
      'example.org',
      'subject CN'
    );
    // Public key components should be identical
    assert.strictEqual(
      parsed.publicKey.n.toString(16),
      cert.publicKey.n.toString(16),
      'public key modulus'
    );
    assert.strictEqual(
      parsed.publicKey.e.toString(16),
      cert.publicKey.e.toString(16),
      'public key exponent'
    );
    // Signature OID should be preserved
    assert.strictEqual(parsed.signatureOid, cert.signatureOid, 'signatureOid');
    // When computeHash is true, a message‑digest object should be attached
    assert.ok(parsed.md, 'md should be defined when computeHash is true');

    done();
  });
});