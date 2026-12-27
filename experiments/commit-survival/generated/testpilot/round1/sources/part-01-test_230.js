/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge RSA public key PEM conversion', function () {
  it('should produce a PEM with the correct header/footer and line length (default maxline = 64)', function (done) {
    // Generate a small RSA key pair – fast enough for unit tests
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // ----- Default maxline (64) -----
    const pemDefault = forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey);
    // -----------------------------------------------------------------
    // 1️⃣  Verify PEM header / footer (ignore line‑ending differences)
    // -----------------------------------------------------------------
    assert.ok(
      pemDefault.startsWith('-----BEGIN RSA PUBLIC KEY-----'),
      'Missing PEM header'
    );
    assert.ok(
      pemDefault.trimEnd().endsWith('-----END RSA PUBLIC KEY-----'),
      'Missing PEM footer'
    );

    // ---------------------------------------------------------------
    // 2️⃣  Split into lines and check that each data line ≤ 64 chars
    // ---------------------------------------------------------------
    // Remove the header and footer lines first
    const pemLines = pemDefault
      .spl