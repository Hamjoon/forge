let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pki.certificationRequestToAsn1', function (done) {
    // Generate a small RSA key pair (512 bits is sufficient for a quick test)
    let keys = node_forge.pki.rsa.generateKeyPair(512);

    // Create a certification request (CSR)
    let csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;

    // Set the subject (DN) of the CSR
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);

    // Ensure the CSR has an (empty) attributes array – some Forge functions
    // expect this property to exist and will try to read its length.
    csr.setAttributes([]);

    // Sign the CSR with the private key
    csr.sign(keys.privateKey);

    // Verify that the CSR is well‑formed
    assert.ok(csr.verify(), 'Initial CSR verification failed');

    // Convert the CSR to an ASN.1 object
    let asn1 = node_forge.pki.certificationRequestToAsn1(csr);
    // Basic sanity check that an ASN.1 object was returned
    assert.ok(asn1, 'certificationRequestToAsn1 returned a falsy value');

    // Convert the ASN.1 back to a CSR
    let csrFromAsn1 = node_forge.pki.certificationRequestFromAsn1(asn1);
    // Verify the round‑tripped CSR
    assert.ok(csrFromAsn1.verify(), 'Round‑tripped CSR verification failed');

    // Ensure that the subject attributes survived the round‑trip unchanged
    assert.deepStrictEqual(
      csrFromAsn1.subject.attributes,
      csr.subject.attributes,
      'Subject attributes differ after ASN.1 conversion'
    );

    done();
  });
});