let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificateFromPem', function (done) {
    // ----- Success case ----------------------------------------------------
    const pki = node_forge.pki;
    // generate a tiny self‑signed certificate (512‑bit key is enough for a test)
    const keys = pki.rsa.generateKeyPair(512);
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);
    const pem = pki.certificateToPem(cert);

    // parse the PEM back to a certificate object
    const parsed = pki.certificateFromPem(pem);
    assert.strictEqual(parsed.subject.getField('CN').value, 'example.org');

    // ----- Wrong header type ------------------------------------------------
    // Use a PEM that is a PRIVATE KEY – the function should throw.
    const privateKeyPem = pki.privateKeyToPem(keys.privateKey);
    assert.throws(
      () => pki.certificateFromPem(privateKeyPem),
      // node‑forge throws an Error whose message contains the offending header.
      err => typeof err === 'object' && /PRIVATE KEY/.test(err.message)
    );

    // ----- Encrypted PEM case -----------------------------------------------
    // Manually create an encrypted PEM block for a certificate
    const der = pki.certificateToAsn1(cert);
    const derBytes = node_forge.asn1.toDer(der).getBytes();
    const encryptedPem = node_forge.pem.encode({
      type: 'CERTIFICATE',
      body: derBytes,
      procType: { type: 'ENCRYPTED', version: '1' }
    });
    assert.throws(
      () => pki.certificateFromPem(encryptedPem),
      /encrypted/
    );

    done();
  });
});