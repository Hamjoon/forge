/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // give the test a bit more time – 512‑bit RSA generation can be slow on CI
  this.timeout(10000);

  it('test node-forge.pki.privateKeyInfoToPem', function (done) {
    // generate a small RSA key pair (asynchronous style using a callback)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      // Convert the private key to a PrivateKeyInfo ASN.1 object
      const privateKeyInfoAsn1 = forge.pki.privateKeyToAsn1(keypair.privateKey);

      // Encode with a deliberately small maxline to test line‑wrapping
      const maxline = 10;
      const pem = forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1, maxline);

      // ----- Basic PEM format checks -------------------------------------------------
      assert.ok(
        pem.startsWith('-----BEGIN PRIVATE KEY-----'),
        'PEM should start with proper header'
      );
      assert.ok(
        pem.trim().endsWith('-----END PRIVATE KEY-----'),
        'PEM should end with proper footer'
      );

      // ----- Verify line‑wrapping ----------------------------------------------------
      const lines = pem.spl