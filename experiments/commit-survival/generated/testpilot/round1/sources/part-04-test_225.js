let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('\n');
    // The first and last lines are the header/footer, ignore them
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      assert.ok(line.length <= 64, `PEM line length should be <= 64, got ${line.length}`);
    });

    // Round‑trip: parse the PEM back to a Forge public key and compare key parameters
    const parsedKey = node_forge.pki.publicKeyFromPem(pem);
    // For RSA keys, compare modulus (n) and exponent (e)
    assert.strictEqual(
      publicKey.n.toString(16),
      parsedKey.n.toString(16),
      'Modulus should be identical after round‑trip'
    );
    assert.strictEqual(
      publicKey.e.toString(16),
      parsedKey.e.toString(16),
      'Exponent should be identical after round‑trip'
    );

    // Test the maxline parameter – force a shorter line length
    const shortPem = node_forge.pki.publicKeyToPem(publicKey, 20);
    const shortLines = shortPem.spl})