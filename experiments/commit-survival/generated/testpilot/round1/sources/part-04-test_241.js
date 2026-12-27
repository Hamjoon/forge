/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // key generation can be a little slow, give the test more time
  this.timeout(10000);

  it('test node-forge.pki.certificationRequestToPem', function (done) {
    // -----------------------------------------------------------------
    // 1. Generate a RSA key pair (synchronous version – fast enough for 1024‑bit)
    // -----------------------------------------------------------------
    const keys = forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });

    // -----------------------------------------------------------------
    // 2. Build a CSR (Certificate Signing Request)
    // -----------------------------------------------------------------
    const csr = forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'Virginia' },
      { name: 'localityName', value: 'Blacksburg' },
      { name: 'organizationName', value: 'Test Org' }
    ]);
    csr.sign(keys.privateKey);

    // -----------------------------------------------------------------
    // 3. Convert the CSR to PEM – default and with a custom max line length
    // -----------------------------------------------------------------
    const pemDefault = forge.pki.certificationRequestToPem(csr);
    const maxLine = 64;
    const pemCustom = forge.pki.certificationRequestToPem(csr, maxLine);

    // -----------------------------------------------------------------
    // 4. Basic PEM format checks
    // -----------------------------------------------------------------
    assert.ok(
      pemDefault.startsWith('-----BEGIN CERTIFICATE REQUEST-----'),
      'Default PEM should start with proper header'
    );
    assert.ok(
      pemDefault.trim().endsWith('-----END CERTIFICATE REQUEST-----'),
      'Default PEM should end with proper footer'
    );

    assert.ok(
      pemCustom.startsWith('-----BEGIN CERTIFICATE REQUEST-----'),
      'Custom PEM should start with proper header'
    );
    assert.ok(
      pemCustom.trim().endsWith('-----END CERTIFICATE REQUEST-----'),
      'Custom PEM should end with proper footer'
    );

    // -----------------------------------------------------------------
    // 5. Verify that the custom maxLine actually limits line length
    // -----------------------------------------------------------------
    const lines = pemCustom.spl