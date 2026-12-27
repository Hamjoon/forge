// test_node_forge.js
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.privateKeyToPem', function () {
    // generate a small RSA key pair (synchronous, fast)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const privateKey = keypair.privateKey;

    // 1. Default PEM encoding
    const pemDefault = forge.pki.privateKeyToPem(privateKey);
    // Verify PEM header/footer
    assert.ok(
      pemDefault.startsWith('-----BEGIN RSA PRIVATE KEY-----'),
      'Missing PEM header'
    );
    assert.ok(
      pemDefault.trim().endsWith('-----END RSA PRIVATE KEY-----'),
      'Missing PEM footer'
    );

    // 2. PEM encoding with explicit maxline option
    const maxLine = 48; // choose a line length that is easy to verify
    const pemCustom = forge.pki.privateKeyToPem(privateKey, maxLine);

    // Split into lines, ignore the header/footer and empty lines
    const lines = pemCustom
      .spl