const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.privateKeyToPem', function () {
  // will hold the generated RSA private key
  let privateKey;

  // -------------------------------------------------------------------------
  // Generate a small RSA key pair once for the whole suite.
  // -------------------------------------------------------------------------
  before(function (done) {
    // generate a 512‑bit key (fast for tests) – asynchronous API
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);
      privateKey = keypair.privateKey;
      done();
    });
  });

  after(function () {
    // clear the reference – not strictly required but tidy
    privateKey = null;
  });

  // -------------------------------------------------------------------------
  // Helper to normalise line endings and strip possible CR characters.
  // -------------------------------------------------------------------------
  const cleanLine = line => line.replace(/\r/g, '');

  // -------------------------------------------------------------------------
  // Test the default behaviour (no maxline supplied)
  // -------------------------------------------------------------------------
  it('should return a PEM string with proper header/footer and line length ≤ 64', function () {
    const pem = node_forge.pki.privateKeyToPem(privateKey);
    // PEM must be a string
    assert.strictEqual(typeof pem, 'string');

    // Header / footer must be present
    assert.ok(pem.includes('-----BEGIN RSA PRIVATE KEY-----'), 'missing header');
    assert.ok(pem.includes('-----END RSA PRIVATE KEY-----'), 'missing footer');

    // Split into lines and verify each line (except header/footer) ≤ 64 chars
    const lines = pem.split('\n').filter(l => l.length > 0);
    // first and last lines are header/footer
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      const clean = cleanLine(line);
      assert.ok(clean.length <= 64, `line exceeds 64 characters: ${clean.length}`);
    });
  });

  // -------------------------------------------------------------------------
  // Test the maxline option – use a small value to make the check obvious.
  // -------------------------------------------------------------------------
  it('should respect the maxline option when formatting PEM', function () {
    const maxline = 10; // very small to make the test deterministic
    const pem = node_forge.pki.privateKeyToPem(privateKey, maxline);

    const lines = pem.split('\n').filter(l => l.length > 0);
    const bodyLines = lines.slice(1, -1); // exclude header/footer

    // Every body line must be ≤ maxline characters
    bodyLines.forEach(line => {
      const clean = cleanLine(line);
      assert.ok(clean.length <= maxline,
        `expected line length ≤ ${maxline}, got ${clean.length}`);
    });
  });

  // -------------------------------------------------------------------------
  // Round‑trip test: PEM → privateKey → PEM should yield the same PEM content
  // (ignoring possible line‑break differences).
  // -------------------------------------------------------------------------
  it('should round‑trip correctly via privateKeyFromPem', function () {
    const originalPem = node_forge.pki.privateKeyToPem(privateKey);
    const recoveredKey = node_forge.pki.privateKeyFromPem(originalPem);
    const roundTripPem = node_forge.pki.privateKeyToPem(recoveredKey);

    // Normalise line endings for comparison
    const norm = s => s.replace(/\r?\n/g, '\n').trim();
    assert.strictEqual(norm(roundTripPem), norm(originalPem));
  });

  // -------------------------------------------------------------------------
  // When maxline is 0, node-forge falls back to the default line length (64).
  // Verify that behaviour.
  // -------------------------------------------------------------------------
  it('should fall back to default line length when maxline is 0', function () {
    const pem = node_forge.pki.privateKeyToPem(privateKey, 0);
    const lines = pem.split('\n').filter(l => l.length > 0);
    // Header and footer must still be present
    assert.ok(lines[0].includes('BEGIN RSA PRIVATE KEY'));
    assert.ok(lines[lines.length - 1].includes('END RSA PRIVATE KEY'));

    // Body lines should respect the default 64‑character limit
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      const clean = cleanLine(line);
      assert.ok(clean.length <= 64, `default line length exceeded: ${clean.length}`);
    });
  });

  // -------------------------------------------------------------------------
  // Invalid argument tests
  // -------------------------------------------------------------------------
  const invalidKeys = [null, undefined, 123, 'not a key', {}, []];
  invalidKeys.forEach(value => {
    it(`should throw when called with invalid key ${JSON.stringify(value)}`, function () {
      assert.throws(() => {
        node_forge.pki.privateKeyToPem(value);
      }, /Error|TypeError/);
    });
  });

  // node-forge treats most non‑numeric maxline values as “use default”.
  // Ensure that it does not throw and still returns a valid PEM.
  const invalidMaxlines = [-1, null, undefined, 'abc', {}, []];
  invalidMaxlines.forEach(value => {
    it(`should not throw when maxline is invalid ${JSON.stringify(value)}`, function () {
      const pem = node_forge.pki.privateKeyToPem(privateKey, value);
      // basic sanity checks
      assert.strictEqual(typeof pem, 'string');
      assert.ok(pem.includes('-----BEGIN RSA PRIVATE KEY-----'));
      assert.ok(pem.includes('-----END RSA PRIVATE KEY-----'));
      // No strict line‑length assertion here – behavior may vary for non‑numeric values.
    });
  });
});
