const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs7.messageToPem', function () {
  let signedMsg; // the PKCS#7 SignedData message used in the tests

  // -------------------------------------------------------------------------
  // Setup a simple SignedData message once for the whole suite.
  // -------------------------------------------------------------------------
  before(function () {
    // Create a SignedData message and give it some plain text content.
    const p7 = node_forge.pkcs7;
    signedMsg = p7.createSignedData();
    signedMsg.content = 'Hello Forge PKCS#7!';

    // No signing is required for the PEM‑encoding tests; the object’s
    // `toAsn1` method will still produce a valid ASN.1 structure.
  });

  // No per‑test setup needed, but the hooks are kept for completeness.
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  // -------------------------------------------------------------------------
  // Test the default behaviour (no maxline supplied).
  // -------------------------------------------------------------------------
  it('should encode a SignedData message to PEM with default line length', function () {
    const p7 = node_forge.pkcs7;
    const pem = p7.messageToPem(signedMsg);

    // PEM must be a non‑empty string.
    assert.ok(typeof pem === 'string' && pem.length > 0, 'PEM output is a string');

    // Verify PEM header/footer.
    // Split on LF and trim possible CR characters.
    const lines = pem.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    assert.strictEqual(lines[0], '-----BEGIN PKCS7-----', 'PEM header is correct');
    assert.strictEqual(lines[lines.length - 1], '-----END PKCS7-----', 'PEM footer is correct');

    // Decode the PEM and ensure the type is PKCS7.
    const decoded = node_forge.pem.decode(pem);
    assert.strictEqual(decoded.length, 1, 'Exactly one PEM block decoded');
    assert.strictEqual(decoded[0].type, 'PKCS7', 'Decoded PEM block type is PKCS7');
  });

  // -------------------------------------------------------------------------
  // Test that the optional maxline argument limits line length.
  // -------------------------------------------------------------------------
  it('should respect the maxline argument when encoding PEM', function () {
    const p7 = node_forge.pkcs7;
    const maxLine = 10; // very small to make the test obvious
    const pem = p7.messageToPem(signedMsg, maxLine);

    // Split on LF, trim CR, and discard empty lines.
    const lines = pem.split('\n')
      .map(l => l.replace('\r', '').trim())
      .filter(l => l.length > 0);

    // Remove header and footer.
    const bodyLines = lines.slice(1, -1);

    bodyLines.forEach((line, idx) => {
      // The last body line may be shorter than maxLine; all others must not exceed it.
      assert.ok(line.length <= maxLine, `Line ${idx + 1} exceeds maxline`);
    });
  });
});
