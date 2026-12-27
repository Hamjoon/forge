const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.publicKeyToPem', function () {
    // Generate a RSA key pair (small size for speed in tests)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // Convert the public key to PEM format
    const pem = forge.pki.publicKeyToPem(publicKey);

    // Basic PEM format checks
    assert.ok(
      pem.startsWith('-----BEGIN PUBLIC KEY-----'),
      'PEM should start with header'
    );
    assert.ok(
      pem.trim().endsWith('-----END PUBLIC KEY-----'),
      'PEM should end with footer'
    );

    // Ensure line length does not exceed the default (64 characters) when maxline is not provided
    const lines = pem
      .spl    })
})