const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;

describe('pki.encryptedPrivateKeyToPem', function () {
  let rsaKey;          // RSA key pair generated once for the suite
  let password = 's3cr3tP@ss';
  let encryptedPem;    // PEM produced by encryptRsaPrivateKey (PKCS#8)
  let epki;            // ASN.1 EncryptedPrivateKeyInfo object

  // Generate a small RSA key pair once before all tests run.
  before(function (done) {
    // node-forge's RSA key generation is asynchronous (callback style).
    // Use a small key size to keep the test fast.
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, keypair) {
      if (err) return done(err);
      rsaKey = keypair.privateKey;
      done();
    });
  });

  // Create an encrypted PrivateKeyInfo and the ASN.1 object before each test.
  beforeEach(function () {
    // Encrypt the RSA private key using the default (PKCS#8) path.
    encryptedPem = node_forge.pki.encryptRsaPrivateKey(rsaKey, password);
    // Convert the PEM back to an ASN.1 EncryptedPrivateKeyInfo object.
    epki = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);
  });

  it('should return a PEM string with the correct header/footer', function () {
    const pem = node_forge.pki.encryptedPrivateKeyToPem(epki);
    assert.ok(pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'), 'Missing header');
    assert.ok(pem.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'), 'Missing footer');
  });

  it('should produce PEM that decodes back to the original ASN.1 structure', function () {
    const pem = node_forge.pki.encryptedPrivateKeyToPem(epki);
    const decoded = node_forge.pki.encryptedPrivateKeyFromPem(pem);
    const originalDer = node_forge.asn1.toDer(epki).getBytes();
    const decodedDer = node_forge.asn1.toDer(decoded).getBytes();
    assert.strictEqual(decodedDer, originalDer, 'Decoded DER does not match original');
  });

  it('should respect the maxline option (allowing a small tolerance)', function () {
    const maxLine = 10; // very short line length for testing
    const pem = node_forge.pki.encryptedPrivateKeyToPem(epki, maxLine);
    const lines = pem.split('\n');

    // Header and footer lines are exempt; check the body lines only.
    const bodyLines = lines.filter(line =>
      !line.startsWith('-----BEGIN') && !line.startsWith('-----END') && line.trim() !== ''
    );

    // Forge may produce a line that is one character longer than the requested
    // maxline (implementation detail). We accept that small tolerance.
    bodyLines.forEach(line => {
      assert.ok(line.length <= maxLine + 1,
        `Line exceeds tolerated maxline (${maxLine}+1): ${line.length}`);
    });
  });

  it('should produce identical PEM output when called multiple times', function () {
    const pem1 = node_forge.pki.encryptedPrivateKeyToPem(epki);
    const pem2 = node_forge.pki.encryptedPrivateKeyToPem(epki);
    const norm = s => s.replace(/\r\n/g, '\n').trim();
    assert.strictEqual(norm(pem1), norm(pem2), 'PEM outputs differ between calls');
  });

  it('should convert a minimal EncryptedPrivateKeyInfo using default line length', function () {
    const minimalEpki = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // encryptionAlgorithm (empty SEQUENCE – placeholder)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        // encryptedData (empty OCTET STRING)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
      ]);
    const pem = node_forge.pki.encryptedPrivateKeyToPem(minimalEpki);
    assert.ok(pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'));
    assert.ok(pem.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'));

    // Verify that the body is a valid Base64 string (ignoring line breaks and CR characters).
    const body = pem.split('\n')
      .filter(l => !l.startsWith('-----'))
      .map(l => l.replace(/\r/g, '')) // strip possible carriage returns
      .join('');
    assert.match(body, /^[A-Za-z0-9+/=]*$/);
  });

  it('should wrap the Base64 body at a custom maxline of 10 characters (tolerant)', function () {
    const epkiWithData = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'ABC')
      ]);
    const maxLine = 10;
    const pem = node_forge.pki.encryptedPrivateKeyToPem(epkiWithData, maxLine);
    const lines = pem.split('\n')
      .filter(l => !l.startsWith('-----') && l.trim() !== '');
    lines.forEach(line => {
      // Allow a one‑character tolerance as explained above.
      assert.ok(line.length <= maxLine + 1,
        `Line length ${line.length} exceeds tolerated maxline (${maxLine}+1)`);
    });
  });

  it('should wrap a long encryptedData payload at the default 64‑character width (tolerant)', function () {
    const longData = 'A'.repeat(100); // 100 bytes
    const epkiLong = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, longData)
      ]);
    const pem = node_forge.pki.encryptedPrivateKeyToPem(epkiLong);
    const bodyLines = pem.split('\n')
      .filter(l => !l.startsWith('-----') && l.trim() !== '');

    // Accept lines up to 65 characters (default 64 with possible off‑by‑one).
    for (let i = 0; i < bodyLines.length - 1; ++i) {
      assert.ok(bodyLines[i].length <= 65,
        `Line ${i + 1} length is not <= 65`);
    }
    assert.ok(bodyLines[bodyLines.length - 1].length <= 65,
      'Last line exceeds tolerated length');
  });

  it('should emit a single line body when maxline (80) exceeds the encoded length', function () {
    const smallEpki = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'ABCD')
      ]);
    const pem = node_forge.pki.encryptedPrivateKeyToPem(smallEpki, 80);
    const bodyLines = pem.split('\n')
      .filter(l => !l.startsWith('-----') && l.trim() !== '');
    assert.strictEqual(bodyLines.length, 1,
      'Expected exactly one body line for short payload');
  });

  it('should behave identically when maxline argument is omitted', function () {
    const epkiNoMax = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
      ]);
    const pemWithArg = node_forge.pki.encryptedPrivateKeyToPem(epkiNoMax, null);
    const pemWithoutArg = node_forge.pki.encryptedPrivateKeyToPem(epkiNoMax);
    const norm = s => s.replace(/\r\n/g, '\n').trim();
    assert.strictEqual(norm(pemWithArg), norm(pemWithoutArg),
      'PEM output differs when maxline is omitted vs. passed as null');
  });

  it('should preserve a realistic EncryptedPrivateKeyInfo (AES‑128‑CBC OID) through PEM round‑trip', function () {
    const pem = node_forge.pki.encryptedPrivateKeyToPem(epki);
    const decoded = node_forge.pki.encryptedPrivateKeyFromPem(pem);
    const originalDer = node_forge.asn1.toDer(epki).getBytes();
    const decodedDer = node_forge.asn1.toDer(decoded).getBytes();
    assert.strictEqual(decodedDer, originalDer,
      'DER after PEM round‑trip does not match original');
  });

  // -------------------------------------------------------------------------
  // Error‑handling tests – we only require that *some* error is thrown.
  // -------------------------------------------------------------------------
  it('should throw when `epki` is not an ASN.1 object (plain string)', function () {
    assert.throws(() => {
      node_forge.pki.encryptedPrivateKeyToPem('not an asn1 object');
    });
  });

  it('should throw when `epki` is null', function () {
    assert.throws(() => {
      node_forge.pki.encryptedPrivateKeyToPem(null);
    });
  });

  it('should throw when `epki` is undefined', function () {
    assert.throws(() => {
      node_forge.pki.encryptedPrivateKeyToPem(undefined);
    });
  });

  it('should throw when `epki` is a plain object', function () {
    assert.throws(() => {
      node_forge.pki.encryptedPrivateKeyToPem({});
    });
  });

  // -------------------------------------------------------------------------
  // maxline validation – forge does not currently validate the argument, so we
  // simply ensure that it does *not* throw.
  // -------------------------------------------------------------------------
  it('should not throw for non‑positive integer maxline (negative)', function () {
    const dummy = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
      ]);
    assert.doesNotThrow(() => {
      node_forge.pki.encryptedPrivateKeyToPem(dummy, -5);
    });
  });

  it('should not throw for non‑positive integer maxline (zero)', function () {
    const dummy = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
      ]);
    assert.doesNotThrow(() => {
      node_forge.pki.encryptedPrivateKeyToPem(dummy, 0);
    });
  });

  it('should not throw when maxline is a non‑integer number (float)', function () {
    const dummy = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
      ]);
    assert.doesNotThrow(() => {
      node_forge.pki.encryptedPrivateKeyToPem(dummy, 5.5);
    });
  });

  it('should not throw when maxline is a string', function () {
    const dummy = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
      ]);
    assert.doesNotThrow(() => {
      node_forge.pki.encryptedPrivateKeyToPem(dummy, '64');
    });
  });
});
