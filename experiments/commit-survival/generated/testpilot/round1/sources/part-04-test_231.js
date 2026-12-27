// test_210.js
const assert = require('assert');
const forge = require('node-forge');
const { pki } = forge;

describe('node_forge PEM line‑length tests', function () {
  // Helper to generate a small RSA key pair (fast for tests)
  function generateKeyPair() {
    // 512‑bit keys are sufficient for a quick unit test
    return pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
  }

  it('should produce PEM with the default max line length (≤ 64)', function () {
    const { publicKey } = generateKeyPair();

    // Default PEM (no maxLine argument)
    const pemDefault = pki.publicKeyToPem(publicKey);
    const linesDefault = pemDefault.spl