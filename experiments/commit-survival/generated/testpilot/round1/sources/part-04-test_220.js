// test_213_fixed.js
const { describe, it } = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('should generate a PEM and validate its body lines', function () {
    // -----------------------------------------------------------------
    // 1. Generate a RSA key pair (small size is fine for a unit test)
    // -----------------------------------------------------------------
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // -----------------------------------------------------------------
    // 2. Convert the public key to PEM (default max line length)
    // -----------------------------------------------------------------
    const pem = forge.pki.publicKeyToPem(publicKey);

    // Split the PEM into individual lines
    const lines = pem.spl