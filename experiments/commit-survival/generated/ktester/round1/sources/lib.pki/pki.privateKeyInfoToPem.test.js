const assert = require('assert');
const node_forge = require('node-forge');
const asn1 = node_forge.asn1; // ASN.1 utilities used to build a test PrivateKeyInfo

/**
 * Helper to split a PEM string into clean lines (removes trailing CR characters).
 * node-forge may use CRLF (`\r\n`) line endings, while the tests originally assumed LF only.
 */
function splitPemLines(pem) {
  return pem.split('\n').map(line => line.replace(/\r$/, ''));
}

describe('pki.privateKeyInfoToPem', function () {
  // No external resources are needed, but the hooks are kept for symmetry
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should return a PEM string with the correct header/footer', function () {
    // Build a minimal (empty) PrivateKeyInfo ASN.1 structure.
    // In practice a PrivateKeyInfo is a SEQUENCE; an empty one is sufficient
    // for exercising the conversion logic.
    const privateKeyInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [] // empty content
    );

    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfo);
    const lines = splitPemLines(pem);

    // Verify PEM header and footer
    assert.strictEqual(lines[0], '-----BEGIN PRIVATE KEY-----', 'PEM header is incorrect');
    // The footer is the penultimate line because the last line is an empty string after the final newline
    assert.strictEqual(lines[lines.length - 2], '-----END PRIVATE KEY-----', 'PEM footer is incorrect');

    // The body should be non‑empty Base64 data
    const body = lines.slice(1, -2).join('');
    assert.ok(body.length > 0, 'PEM body should contain data');
    // Base64 characters only
    assert.match(body, /^[A-Za-z0-9+/=]+$/);
  });

  it('should honor the maxline option', function () {
    const privateKeyInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [] // empty content
    );

    const maxline = 4; // force very short lines
    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfo, maxline);
    const lines = splitPemLines(pem);

    // Remove header and footer lines
    const bodyLines = lines.slice(1, -2);

    // Every body line length must be <= maxline
    bodyLines.forEach((line, idx) => {
      assert.ok(line.length <= maxline,
        `Line ${idx + 1} exceeds maxline (${line.length} > ${maxline})`);
    });
  });

  it('should throw when a non‑ASN.1 object is supplied', function () {
    // Passing something that is not an ASN.1 object should cause forge's
    // asn1.toDer to throw a TypeError.
    assert.throws(() => {
      node_forge.pki.privateKeyInfoToPem(null);
    }, /TypeError|invalid|asn1/);
  });
});
