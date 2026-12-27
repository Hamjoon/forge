let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificationRequestToPem', function(done) {
    // generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a CSR and populate it
    const csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }, {
      name: 'countryName',
      value: 'US'
    }, {
      shortName: 'ST',
      value: 'Virginia'
    }, {
      name: 'localityName',
      value: 'Blacksburg'
    }, {
      name: 'organizationName',
      value: 'Test Org'
    }]);

    // sign the CSR
    csr.sign(keys.privateKey);

    // convert CSR to PEM using the function under test
    const pem = node_forge.pki.certificationRequestToPem(csr);

    // basic sanity checks on the PEM output
    assert.strictEqual(typeof pem, 'string', 'PEM output should be a string');
    assert(pem.startsWith('-----BEGIN CERTIFICATE REQUEST-----'), 'PEM should start with proper header');
    assert(pem.trim().endsWith('-----END CERTIFICATE REQUEST-----'), 'PEM should end with proper footer');

    // round‑trip: parse the PEM back to a CSR and compare subject attributes
    const parsedCsr = node_forge.pki.certificationRequestFromPem(pem);
    assert.deepStrictEqual(
      parsedCsr.subject.attributes.map(a => ({name: a.name, value: a.value})),
      csr.subject.attributes.map(a => ({name: a.name, value: a.value})),
      'Parsed CSR subject should match original'
    );

    done();
  });
});