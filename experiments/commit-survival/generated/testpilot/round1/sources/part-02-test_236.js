let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificationRequest', function(done) {
    // Generate a small RSA key pair (sufficient for a unit test)
    const keys = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a new certification request (CSR)
    const csr = forge.pki.createCertificationRequest();

    // Set the subject attributes
    csr.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ]);

    // Assign the public key to the CSR
    csr.publicKey = keys.publicKey;

    // ---- Add a custom attribute (challengePassword) ----
    // Use the correct OID from forge.oids (not forge.pki.oids)
    const challengeOid = forge.oids.challengePassword; // '1.2.840.113549.1.9.7'
    // Add the attribute before signing – this is the recommended way
    csr.setAttributes([{
      type: challengeOid,
      // For a simple string value the library will encode it as a UTF8String
      value: 'secret'
    }]);

    // Sign the CSR with the private key (default digest is SHA-1)
    csr.sign(keys.privateKey);

    // Verify that the CSR verifies correctly using its own public key
    const verified = csr.verify();
    assert.strictEqual(verified, true, 'CSR should verify successfully');

    // Ensure the signature OID matches the expected OID for SHA-1 with RSA
    const expectedOid = forge.oids.sha1WithRSAEncryption;
    assert.strictEqual(csr.signatureOid, expectedOid, 'Signature OID should be SHA-1 with RSA');

    // Test that subject attribute retrieval works (CN = commonName)
    const cnAttr = csr.subject.getField('CN');
    assert.ok(cnAttr, 'Common Name attribute should be present');
    assert.strictEqual(cnAttr.value, 'example.org', 'Common Name value should match');

    // Retrieve the custom attribute via getAttribute
    const retrievedAttr = csr.getAttribute('challengePassword');
    assert.ok(retrievedAttr, 'Custom attribute should be retrievable');
    assert.strictEqual(retrievedAttr.value, 'secret', 'Custom attribute value should match');

    done();
  });
});