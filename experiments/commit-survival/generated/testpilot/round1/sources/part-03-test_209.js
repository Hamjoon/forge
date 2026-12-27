let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificationRequestFromPem', function (done) {
    // ----- Happy path: valid CSR PEM -----
    const pki = node_forge.pki;
    // generate a small RSA key pair for speed
    const keys = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const csr = pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    csr.sign(keys.privateKey);
    const validPem = pki.certificationRequestToPem(csr);

    // Parse the PEM back to a CSR object
    const parsedCsr = pki.certificationRequestFromPem(validPem);
    // Verify that the parsed CSR contains the expected subject CN
    const subject = parsedCsr.subject.attributes.find(attr => attr.name === 'commonName');
    assert(subject, 'Subject should contain a commonName attribute');
    assert.strictEqual(subject.value, 'example.org');

    // ----- Error case 1: wrong PEM header type -----
    const privateKeyPem = pki.privateKeyToPem(keys.privateKey);
    assert.throws(() => {
      pki.certificationRequestFromPem(privateKeyPem);
    }, err => {
      // node‑forge throws a generic Error with a message that contains the
      // offending PEM type. It does **not** attach a custom `headerType`
      // property, so we only check the message.
      return err instanceof Error &&
        err.message.includes('PEM header type is not "CERTIFICATE REQUEST"') &&
        err.message.includes('PRIVATE KEY');
    }, 'Expected error for wrong PEM header type');

    // ----- Error case 2: encrypted PEM detection -----
    // Simulate an encrypted PEM by inserting the Proc‑Type and DEK‑Info
    // headers before the base64 body.  node‑forge will detect the
    // "Proc-Type: 4,ENCRYPTED" line and throw an appropriate error.
    const encryptedPem = validPem
      .replace(
        '-----BEGIN CERTIFICATE REQUEST-----',
        '-----BEGIN CERTIFICATE REQUEST-----\nProc-Type: 4,ENCRYPTED\nDEK-Info: DES-CBC,0123456789ABCDEF'
      );

    assert.throws(() => {
      pki.certificationRequestFromPem(encryptedPem);
    }, err => {
      return err instanceof Error &&
        err.message.includes('Encrypted PEM data is not supported');
    }, 'Expected error for encrypted PEM');

    done();
  });
});