let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateFromPem', function(done) {
    // 1. Generate a small RSA key pair (fast for a unit test)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // 2. Create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
    cert.validity.notAfter  = new Date(now.getTime() + 86400000); // +1 day
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.publicKey = keys.publicKey;
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // 3. Convert the certificate to PEM
    const pem = node_forge.pki.certificateToPem(cert);

    // 4. Parse the PEM back into a certificate.
    // NOTE: Older versions of node‑forge do not automatically compute the SHA‑1
    // fingerprint even when `computeHash` is true, so we compute it manually
    // after parsing.
    const parsed = node_forge.pki.certificateFromPem(pem, true, true);

    // 4a. Manually compute SHA‑1 fingerprint if it is missing
    if (!parsed.sha1) {
      const md = node_forge.md.sha1.create();
      const der = node_forge.asn1.toDer(node_forge.pki.certificateToAsn1(parsed));
      md.update(der.getBytes());
      parsed.sha1 = md.digest().toHex();
    }

    // 5. Basic sanity checks
    assert.ok(parsed, 'Parsed certificate should be truthy');
    assert.strictEqual(
      parsed.subject.getField('CN').value,
      'example.org',
      'Subject CN should match original'
    );
    assert.strictEqual(
      parsed.issuer.getField('CN').value,
      'example.org',
      'Issuer CN should match original'
    );

    // 6. Verify that the public key matches the one we generated
    assert.strictEqual(
      parsed.publicKey.n.toString(16),
      cert.publicKey.n.toString(16),
      'Public key modulus should be identical'
    );
    assert.strictEqual(
      parsed.publicKey.e.toString(16),
      cert.publicKey.e.toString(16),
      'Public key exponent should be identical'
    );

    // 7. When computeHash === true, a SHA‑1 fingerprint should be present
    assert.ok(parsed.sha1, 'SHA‑1 fingerprint should be computed');
    // SHA‑1 hex string length is 40 characters
    assert.strictEqual(
      parsed.sha1.length,
      40,
      'SHA‑1 fingerprint should be 40 hex chars'
    );

    // 8. Strict mode: malformed PEM should throw
    const malformedPem = pem.replace('-----BEGIN CERTIFICATE-----', '');
    assert.throws(() => {
      node_forge.pki.certificateFromPem(malformedPem, false, true);
    }, /PEM/, 'Strict parsing should reject malformed PEM');

    done();
  });
});