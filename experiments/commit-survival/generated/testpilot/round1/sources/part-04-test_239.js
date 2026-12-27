let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificationRequestToPem', function (done) {
    // generate a small RSA key pair (kept small for speed)
    const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create a certification request (CSR)
    const csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ]);
    // sign the CSR
    csr.sign(keys.privateKey);

    // ----- Test default PEM encoding -----
    const pemDefault = node_forge.pki.certificationRequestToPem(csr);

    // PEM should start and end with the proper delimiters (ignore line‑ending differences)
    assert.ok(
      pemDefault.startsWith('-----BEGIN CERTIFICATE REQUEST-----'),
      'Missing BEGIN delimiter'
    );
    assert.ok(
      pemDefault.trim().endsWith('-----END CERTIFICATE REQUEST-----'),
      'Missing END delimiter'
    );

    // Decode the PEM back to a CSR and compare a few fields
    const parsedCsr = node_forge.pki.certificationRequestFromPem(pemDefault);

    // Ensure the subject attributes match
    const origSubject = csr.subject.attributes;
    const parsedSubject = parsedCsr.subject.attributes;
    assert.strictEqual(
      origSubject.length,
      parsedSubject.length,
      'Subject attribute count differs'
    );
    for (let i = 0; i < origSubject.length; ++i) {
      assert.strictEqual(
        origSubject[i].type,
        parsedSubject[i].type,
        `Subject type mismatch at index ${i}`
      );
      assert.strictEqual(
        origSubject[i].value,
        parsedSubject[i].value,
        `Subject value mismatch at index ${i}`
      );
    }

    // ----- Test maxline option -----
    const maxLine = 10; // force short lines
    const pemMaxLine = node_forge.pki.certificationRequestToPem(csr, maxLine);
    const lines = pemMaxLine.spl    })
})