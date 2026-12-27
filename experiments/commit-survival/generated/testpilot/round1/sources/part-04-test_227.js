// test_225.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge PEM handling', function () {
  it('should generate a PEM with correct line lengths and round‑trip correctly', function () {
    // -------------------------------------------------------------------------
    // 1. Generate a small RSA key pair (fast for tests)
    // -------------------------------------------------------------------------
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // -------------------------------------------------------------------------
    // 2. Convert the public key to PEM (default max line length = 64)
    // -------------------------------------------------------------------------
    const pem = forge.pki.publicKeyToPem(publicKey);
    // Split into lines – the PEM ends with a trailing newline, so filter out empty strings
    const lines = pem.spl