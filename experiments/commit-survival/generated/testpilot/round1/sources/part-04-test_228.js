// test_225.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge PEM handling', function () {
  it('\n').filter(l => l.length > 0);

    // -------------------------------------------------------------------------
    // 3. Verify that every body line (i.e. everything except the header/footer)
    //    is at most 64 characters long
    // -------------------------------------------------------------------------
    // The first line is the header, the last line is the footer
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      assert.ok(
        line.length <= 64,
        `PEM line length should be <= 64, got ${line.length}`
      );
    });

    // -------------------------------------------------------------------------
    // 4. Round‑trip: parse the PEM back to a Forge public key and compare
    //    the key parameters (modulus n and exponent e)
    // -------------------------------------------------------------------------
    const parsedKey = forge.pki.publicKeyFromPem(pem);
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

    // -------------------------------------------------------------------------
    // 5. Test the `maxline` parameter – force a shorter line length (e.g. 20)
    // -------------------------------------------------------------------------
    const shortPem = forge.pki.publicKeyToPem(publicKey, 20);
    const shortLines = shortPem.spl