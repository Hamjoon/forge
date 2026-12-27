let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificationRequest', function(done) {
    // Generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a new CSR object
    const csr = node_forge.pki.createCertificationRequest();

    // Attach the public key and set the subject attributes
    csr.publicKey = keys.publicKey;
    csr.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'Virginia' },
      { name: 'localityName', value: 'Blacksburg' },
      { name: 'organizationName', value: 'Test Org' }
    ]);

    // Sign the CSR with the private key (defaults to SHA-1)
    csr.sign(keys.privateKey);

    // Verify the CSR using its own public key
    const verified = csr.verify();

    // Assertions
    assert.strictEqual(verified, true, 'CSR should verify with its own public key');
    assert.ok(csr.signatureOid, 'signatureOid should be set after signing');
    assert.ok(csr.md, 'md (message digest) should be set after signing');

    done();
  });
});