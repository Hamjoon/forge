// test-node_forge.js
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('publicKeyToPem produces a valid PEM string', function () {
    // Generate a small RSA key pair (synchronous, no external resources)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // Convert the public key to PEM
    const pem = forge.pki.publicKeyToPem(publicKey);

    // -----------------------------------------------------------------
    // 1️⃣  Verify the PEM delimiters (allow both LF and CRLF line endings)
    // -----------------------------------------------------------------
    //   BEGIN delimiter
    assert.ok(
      /^-----BEGIN PUBLIC KEY-----\r?\n/.test(pem),
      'PEM should start with BEGIN delimiter'
    );
    //   END delimiter (may be followed by a final newline)
    assert.ok(
      /\r?\n-----END PUBLIC KEY-----\r?\n?$/.test(pem),
      'PEM should end with END delimiter'
    );

    // -----------------------------------------------------------------
    // 2️⃣  Verify that every interior line is ≤ 64 characters
    // -----------------------------------------------------------------
    // Split on either LF or CRLF, discard empty trailing line(s)
    const lines = pem.spl