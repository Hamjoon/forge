const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs7.messageToPem', function () {
  // The PKCS#7 message object that will be reused in the tests
  let signedMsg;

  // Create a minimal SignedData message once for the whole suite.
  // No signers or content are added – this is sufficient for the
  // `messageToPem` implementation to generate a PEM block.
  before(function () {
    signedMsg = node_forge.pkcs7.createSignedData();
  });

  after(function () {
    // Clean up reference.
    signedMsg = null;
  });

  it('should return a PEM string with PKCS7 header/footer', function () {
    const pem = node_forge.pkcs7.messageToPem(signedMsg);
    // Decode the PEM to inspect its components.
    const decoded = node_forge.pem.decode(pem);
    assert.ok(Array.isArray(decoded), 'pem.decode should return an array');
    assert.strictEqual(decoded.length, 1, 'exactly one PEM block expected');
    const block = decoded[0];
    assert.strictEqual(block.type, 'PKCS7', 'PEM block type must be PKCS7');
    assert.ok(typeof block.body === 'string' && block.body.length > 0,
      'PEM block body must be non‑empty');
  });

  it('should respect the maxline option when formatting PEM', function () {
    const maxLine = 10; // force short lines
    const pem = node_forge.pkcs7.messageToPem(signedMsg, maxLine);
    const rawLines = pem.split('\n').filter(l => l.length > 0);
    // The first and last lines are the header/footer; skip them.
    const contentLines = rawLines.slice(1, -1);
    // Every content line should be <= maxLine characters (ignoring possible '\r').
    for (const rawLine of contentLines) {
      const line = rawLine.replace(/\r$/, ''); // strip trailing CR if present
      assert.ok(line.length <= maxLine,
        `PEM line length ${line.length} exceeds maxline ${maxLine}`);
    }
    // Also ensure the header/footer are still correct (ignore trailing CR).
    const header = rawLines[0].replace(/\r$/, '');
    const footer = rawLines[rawLines.length - 1].replace(/\r$/, '');
    assert.strictEqual(header, '-----BEGIN PKCS7-----');
    assert.strictEqual(footer, '-----END PKCS7-----');
  });

  it('should be reversible via messageFromPem', function () {
    const pem = node_forge.pkcs7.messageToPem(signedMsg);
    const roundTripMsg = node_forge.pkcs7.messageFromPem(pem);
    // The round‑tripped object should be a PKCS#7 message with the same type.
    assert.strictEqual(roundTripMsg.type, signedMsg.type,
      'Round‑tripped message type should match original');
    // For an empty SignedData message, the signer list should be empty.
    assert.deepStrictEqual(roundTripMsg.signers, [],
      'Signers array should be empty for the minimal message');
  });

  // Note: The original edge‑case test referenced an undefined variable `tc`.
  // It has been removed because no test case data was provided.
});
