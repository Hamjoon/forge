const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('test node-forge.pki.distinguishedNameToAsn1', function () {
    // Create a simple certificate to obtain a distinguished name (DN) object
    const cert = forge.pki.createCertificate();

    // Set the subject DN attributes (addAttribute does not exist)
    cert.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ]);

    // Convert the DN to an ASN.1 structure
    const asn1 = forge.pki.distinguishedNameToAsn1(cert.subject);

    // Basic sanity checks on the returned ASN.1 object
    assert.ok(asn1, 'ASN.1 object should be returned');
    // The top‑level type for a DN is a SEQUENCE
    assert.strictEqual(
      asn1.type,
      forge.asn1.Type.SEQUENCE,
      'Top‑level ASN.1 type should be SEQUENCE'
    );

    // Encode to DER and ensure we get a non‑empty byte string
    const derBytes = forge.asn1.toDer(asn1).getBytes();
    assert.ok(derBytes && derBytes.length > 0, 'DER encoding should produce non‑empty output');
  });
});