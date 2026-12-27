const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyToPem', function () {
  let keyPair; // will hold the RSA key pair for the whole suite

  // -------------------------------------------------------------------------
  // Suite‑level setup – generate a small RSA key pair once.  The key size is
  // deliberately tiny (512 bits) so the test runs quickly while still being
  // a valid RSA key for node‑forge.
  // -------------------------------------------------------------------------
  before(function () {
    // generateKeyPair is synchronous when called without a callback.
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(keyPair && keyPair.publicKey, 'Failed to generate RSA key pair');
  });

  after(function () {
    // Release the generated key pair (helps GC in long test runs).
    keyPair = null;
  });

  // -------------------------------------------------------------------------
  // Test 1 – basic conversion: the PEM string must contain the proper header
  // and footer and must be a non‑empty string.
  // -------------------------------------------------------------------------
  it('should convert a public RSA key to PEM with default line length', function () {
    const pem = node_forge.pki.publicKeyToPem(keyPair.publicKey);

    // PEM must start and end with the correct delimiters.
    assert.ok(pem.startsWith('-----BEGIN PUBLIC KEY-----'), 'Missing PEM header');
    assert.ok(pem.trim().endsWith('-----END PUBLIC KEY-----'), 'Missing PEM footer');

    // Extract the body (everything between the header and footer) and strip
    // any line‑break characters. This approach works regardless of whether the
    // platform uses LF or CRLF line endings.
    const body = pem
      .replace(/-----BEGIN PUBLIC KEY-----/, '')
      .replace(/-----END PUBLIC KEY-----/, '')
      .replace(/\r?\n/g, '');

    assert.ok(/^[A-Za-z0-9+/=]+$/.test(body), 'PEM body is not valid base64');
    assert.ok(body.length > 0, 'PEM body is empty');
  });

  // -------------------------------------------------------------------------
  // Test 2 – custom maxline: each line of the base64 payload must be ≤
  // the supplied maxline value (header/footer are exempt).
  // -------------------------------------------------------------------------
  it('should respect the maxline option', function () {
    const maxLine = 10; // a deliberately small value to make the check easy
    const pem = node_forge.pki.publicKeyToPem(keyPair.publicKey, maxLine);
    const lines = pem.split('\n');

    // Remove any header/footer lines (they start with -----) and ignore empty lines.
    const payloadLines = lines.filter(line => line && !line.startsWith('-----'));

    payloadLines.forEach((line, idx) => {
      // Trim possible carriage‑return characters before measuring length.
      const cleanLine = line.replace(/\r/g, '');
      assert.ok(
        cleanLine.length <= maxLine,
        `Line ${idx + 1} exceeds maxline (${cleanLine.length} > ${maxLine})`
      );
    });
  });

  // -------------------------------------------------------------------------
  // Test 3 – invalid input: calling the function with an object that does not
  // look like a public key should throw an error (node‑forge will eventually
  // try to access key.n / key.e and fail).
  // -------------------------------------------------------------------------
  it('should throw when called with an invalid key object', function () {
    assert.throws(() => {
      // Pass a plain object; node‑forge will attempt to read .n and .e.
      node_forge.pki.publicKeyToPem({});
    }, TypeError);
  });

  it('should throw when called with null', function () {
    assert.throws(() => {
      node_forge.pki.publicKeyToPem(null);
    }, TypeError);
  });

  it('should ignore extra properties on a valid key object', function () {
    // Clone the valid key and add a bogus property.
    const keyWithExtra = Object.assign({ foo: 'bar' }, keyPair.publicKey);
    const pem = node_forge.pki.publicKeyToPem(keyWithExtra);

    // Header / footer must still be correct.
    assert.ok(pem.startsWith('-----BEGIN PUBLIC KEY-----'), 'Missing PEM header');
    assert.ok(pem.trim().endsWith('-----END PUBLIC KEY-----'), 'Missing PEM footer');

    // Verify the PEM can be parsed back to the original key.
    const parsedKey = node_forge.pki.publicKeyFromPem(pem);
    // The modulus (n) and exponent (e) should match the original key.
    assert.strictEqual(
      parsedKey.n.toString(16),
      keyPair.publicKey.n.toString(16),
      'Modulus mismatch after round‑trip'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      keyPair.publicKey.e.toString(16),
      'Exponent mismatch after round‑trip'
    );
  });
});
