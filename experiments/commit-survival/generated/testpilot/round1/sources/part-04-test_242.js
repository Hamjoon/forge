// test-node_forge.js
const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('test node-forge.pki.certificationRequestToPem', function () {
    // Generate a small RSA key pair (512 bits is enough for a quick test)
    const keys = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Create a certification request (CSR)
    const csr = forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);

    // Sign the CSR
    csr.sign(keys.privateKey);

    // Verify that the CSR is well‑formed.
    // In recent versions of node‑forge the verification helper is not exported;
    // the CSR object itself provides a `verify()` method.
    assert.ok(csr.verify(), 'CSR verification failed');

    // Convert CSR to PEM without specifying maxline
    const pem = forge.pki.certificationRequestToPem(csr);
    // Basic PEM format checks
    assert.ok(
      pem.startsWith('-----BEGIN CERTIFICATE REQUEST-----'),
      'Missing PEM header'
    );
    assert.ok(
      pem.includes('-----END CERTIFICATE REQUEST-----'),
      'Missing PEM footer'
    );

    // Convert CSR to PEM with a maxline of 64 characters
    const pem64 = forge.pki.certificationRequestToPem(csr, 64);
    const lines = pem64
      .spl