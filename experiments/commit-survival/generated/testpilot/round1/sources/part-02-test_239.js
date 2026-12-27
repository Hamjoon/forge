let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificationRequest', function(done) {
    // generate a 1024‑bit RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});

    // create a certification request (CSR)
    const csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;

    // set the subject attributes
    const subjectAttrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      // use the full attribute name for the state/province (instead of shortName)
      { name: 'stateOrProvinceName', value: 'Virginia' },
      { name: 'localityName', value: 'Blacksburg' },
      { name: 'organizationName', value: 'Test Org' }
    ];
    csr.setSubject(subjectAttrs);

    // sign the CSR with the private key
    csr.sign(keys.privateKey);

    // verify the CSR signature
    const verified = csr.verify();
    assert.ok(verified, 'CSR signature should verify');

    // ensure the CSR subject matches what we set
    const csrSubject = csr.subject.attributes.map(a => ({
      name: a.name || a.shortName,
      value: a.value
    }));
    assert.deepStrictEqual(csrSubject, subjectAttrs, 'CSR subject attributes should match');

    // also check that the public key in the CSR matches the generated one
    const pemFromCsr = node_forge.pki.publicKeyToPem(csr.publicKey);
    const pemOriginal = node_forge.pki.publicKeyToPem(keys.publicKey);
    assert.strictEqual(pemFromCsr, pemOriginal, 'Public key in CSR should equal generated public key');

    done();
  });
});