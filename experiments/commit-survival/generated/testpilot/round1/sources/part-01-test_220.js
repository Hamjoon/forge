let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateFromPem', function(done) {
    // ----- Successful conversion -----
    // generate a tiny key pair and self‑signed cert (speed is more important than security here)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    const pem = node_forge.pki.certificateToPem(cert);
    const parsed = node_forge.pki.certificateFromPem(pem);
    // verify that a couple of fields survived the round‑trip
    assert.strictEqual(parsed.serialNumber, cert.serialNumber);
    assert.strictEqual(parsed.subject.getField('CN').value, 'example.org');

    // ----- Wrong PEM header type -----
    const badPem = [
      '-----BEGIN PRIVATE KEY-----',
      node_forge.util.encode64('dummy'),
      '-----END PRIVATE KEY-----'
    ].join('\n');
    assert.throws(
      () => node_forge.pki.certificateFromPem(badPem),
      err => {
        // node‑forge throws a generic error for the wrong header; we just need to ensure it fails
        return err instanceof Error &&
               err.message.includes('Could not convert certificate from PEM');
      },
      'Expected error for non‑certificate PEM header'
    );

    // ----- Encrypted PEM (should throw) -----
    const encryptedPem = [
      '-----BEGIN CERTIFICATE-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: DES-EDE3-CBC,0123456789ABCDEF',
      node_forge.util.encode64('dummy'),
      '-----END CERTIFICATE-----'
    ].join('\n');
    assert.throws(
      () => node_forge.pki.certificateFromPem(encryptedPem),
      err => err instanceof Error &&
             // node‑forge reports a generic conversion error for malformed PEM
             err.message.includes('Could not convert certificate from PEM'),
      'Expected error for encrypted PEM'
    );

    done();
  });
});