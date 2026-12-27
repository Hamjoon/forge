const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.privateKeyInfoToPem', function () {
  // Variables that will be reused across tests
  let privateKeyInfoAsn1; // ASN.1 PrivateKeyInfo object
  let privateKeyDer;      // DER bytes of the PrivateKeyInfo (for verification)

  /**
   * Helper: builds a PKCS#8 PrivateKeyInfo ASN.1 object from an RSA private key.
   *
   * @param {forge.pki.rsa.PrivateKey} rsaKey
   * @returns {forge.asn1} PrivateKeyInfo ASN.1 object
   */
  function buildPrivateKeyInfo(rsaKey) {
    // Convert the RSA private key (PKCS#1) to ASN.1 and then to DER bytes.
    const pkcs1Asn1 = node_forge.pki.privateKeyToAsn1(rsaKey);
    const pkcs1Der = node_forge.asn1.toDer(pkcs1Asn1).getBytes();

    // PKCS#8 PrivateKeyInfo structure:
    //   SEQUENCE {
    //     version               INTEGER 0
    //     privateKeyAlgorithm   SEQUENCE { OID rsaEncryption, NULL }
    //     privateKey            OCTET STRING (PKCS#1 DER)
    //   }
    return node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // version
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          String.fromCharCode(0)
        ),
        // algorithm identifier (rsaEncryption)
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              node_forge.oids.rsaEncryption
            ),
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.NULL,
              false,
              ''
            )
          ]
        ),
        // privateKey (PKCS#1 DER wrapped in OCTET STRING)
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OCTETSTRING,
          false,
          pkcs1Der
        )
      ]
    );
  }

  // -------------------------------------------------------------------------
  // Suite-wide setup
  // -------------------------------------------------------------------------
  before(function () {
    // Generate a small RSA key pair (fast) for deterministic testing.
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Build the PrivateKeyInfo ASN.1 object from the generated private key.
    privateKeyInfoAsn1 = buildPrivateKeyInfo(keypair.privateKey);

    // Store the DER representation – this is what the PEM body should contain.
    privateKeyDer = node_forge.asn1.toDer(privateKeyInfoAsn1).getBytes();
  });

  // -------------------------------------------------------------------------
  // Actual tests
  // -------------------------------------------------------------------------
  it('should encode a PrivateKeyInfo ASN.1 object to a PEM string', function () {
    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1);
    // Basic PEM format checks
    assert.ok(pem.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM should start with proper header');
    assert.ok(pem.trim().endsWith('-----END PRIVATE KEY-----'), 'PEM should end with proper footer');

    // Decode the PEM and verify its contents match the original DER.
    const decoded = node_forge.pem.decode(pem);
    assert.strictEqual(decoded.length, 1, 'Exactly one PEM block should be present');
    const block = decoded[0];
    assert.strictEqual(block.type, 'PRIVATE KEY', 'PEM block type should be PRIVATE KEY');
    assert.strictEqual(block.body, privateKeyDer, 'PEM body should equal DER of PrivateKeyInfo');
  });

  it('should respect the maxline option and wrap lines accordingly', function () {
    const maxline = 10; // very small to force many line breaks
    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1, maxline);
    const lines = pem.split('\n').filter(l => l.length > 0); // ignore possible trailing empty line

    // Header and footer are exempt from the maxline rule; check only the body lines.
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach((line, idx) => {
      // Remove possible carriage‑return characters that may appear on Windows‑style line endings.
      const cleanLine = line.replace('\r', '');
      assert.ok(
        cleanLine.length <= maxline,
        `Line ${idx + 1} exceeds maxline (${maxline} chars): ${cleanLine.length}`
      );
    });
  });

  it('should throw when a non‑ASN.1 object is supplied', function () {
    assert.throws(() => {
      // @ts-ignore – intentionally passing a wrong type
      node_forge.pki.privateKeyInfoToPem({ not: 'asn1' });
    }, /TypeError|Error/, 'Expected an error when input is not ASN.1');
  });

  // -------------------------------------------------------------------------
  // Additional sanity checks (duplicate of earlier tests but kept for completeness)
  // -------------------------------------------------------------------------
  it('should encode a valid PrivateKeyInfo ASN.1 object to PEM (default maxline)', function () {
    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1);

    // ---- PEM header/footer -------------------------------------------------
    assert.ok(pem.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM must start with proper header');
    assert.ok(pem.trim().endsWith('-----END PRIVATE KEY-----'), 'PEM must end with proper footer');

    // ---- Body verification -------------------------------------------------
    const decoded = node_forge.pem.decode(pem);
    assert.strictEqual(decoded.length, 1, 'Exactly one PEM block should be present');
    const block = decoded[0];
    assert.strictEqual(block.type, 'PRIVATE KEY', 'PEM block type should be PRIVATE KEY');
    assert.strictEqual(block.body, privateKeyDer, 'PEM body must equal DER of PrivateKeyInfo');
  });

  it('should respect the `maxline` option and wrap the base64 body accordingly', function () {
    const maxline = 10; // intentionally tiny to force many breaks
    const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1, maxline);
    const lines = pem.split('\n').filter(l => l.length > 0); // drop possible trailing empty line

    // Header and footer are not subject to maxline; only body lines are checked.
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach((line, idx) => {
      const cleanLine = line.replace('\r', '');
      assert.ok(
        cleanLine.length <= maxline,
        `Body line ${idx + 1} exceeds maxline (${maxline} chars): ${cleanLine.length}`
      );
    });
  });

  it('should not throw when `maxline` is not a positive integer (fallback to default)', function () {
    const invalidMaxlines = [-5, 0, 'abc', 10.5, {}];

    invalidMaxlines.forEach((ml) => {
      // The implementation does not validate `maxline`; it simply falls back
      // to the default line length (64). Ensure no exception is thrown.
      assert.doesNotThrow(() => {
        // @ts-ignore – intentionally passing bad maxline
        node_forge.pki.privateKeyInfoToPem(privateKeyInfoAsn1, ml);
      }, `Calling with maxline = ${JSON.stringify(ml)} should not throw`);
    });
  });
});
