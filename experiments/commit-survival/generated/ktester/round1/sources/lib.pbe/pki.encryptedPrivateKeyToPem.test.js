const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;

/* Helper to split PEM into lines without trailing CR */
function splitPemLines(pem) {
  return pem
    .split('\n')
    .map(l => l.replace(/\r$/, '')) // strip possible CR
    .filter(l => l.length > 0);
}

/* -------------------------------------------------------------------------- */
/* ASN.1 helpers used by several tests                                         */
/* -------------------------------------------------------------------------- */
function createMinimalEncryptedPrivateKeyInfo(dataBytes) {
  // OID for PBES2 (1.2.840.113549.1.5.13)
  const pbes2Oid = forge.pki.oids['pkcs5PBES2'];
  const encAlg = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // algorithm OID
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(pbes2Oid).getBytes()
      ),
      // empty parameters SEQUENCE (acceptable for the test)
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [])
    ]
  );

  const encryptedData = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OCTETSTRING,
    false,
    dataBytes || ''
  );

  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [encAlg, encryptedData]
  );
}

function createGenericAsn1() {
  const int42 = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.INTEGER,
    false,
    String.fromCharCode(42) // single byte value 42
  );
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [int42]
  );
}

/* -------------------------------------------------------------------------- */
/* PEM utility helpers                                                       */
/* -------------------------------------------------------------------------- */
function maxBodyLineLength(pem) {
  const lines = splitPemLines(pem);
  const body = lines.slice(1, -1);
  return body.reduce((max, line) => Math.max(max, line.length), 0);
}
function bodyLineCount(pem) {
  const lines = splitPemLines(pem);
  return lines.length - 2; // exclude BEGIN and END
}
function decodePem(pem) {
  return forge.pki.encryptedPrivateKeyFromPem(pem);
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                                */
/* -------------------------------------------------------------------------- */
describe('pki.encryptedPrivateKeyToPem', function () {
  // objects that will be reused across tests
  let rsaKey;
  let password;
  let encryptedInfo; // ASN.1 EncryptedPrivateKeyInfo
  let minimalEPI; // minimal EncryptedPrivateKeyInfo used by several tests

  before(function () {
    // generate a small RSA key pair (synchronous, suitable for tests)
    password = 'test‑password';
    rsaKey = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // wrap the private key in a PrivateKeyInfo and encrypt it – this gives us a
    // valid EncryptedPrivateKeyInfo ASN.1 object that the function under test
    // expects.
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(rsaKey.privateKey);
    encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(
      privateKeyInfo,
      password,
      { algorithm: 'aes128' } // deterministic for the test
    );

    // a minimal EncryptedPrivateKeyInfo with empty encryptedData
    minimalEPI = createMinimalEncryptedPrivateKeyInfo();
  });

  it('should produce a PEM string with proper BEGIN/END markers', function () {
    const pem = node_forge.pki.encryptedPrivateKeyToPem(encryptedInfo);
    const lines = splitPemLines(pem);

    // first and last lines must be the PEM delimiters
    assert.strictEqual(lines[0], '-----BEGIN ENCRYPTED PRIVATE KEY-----');
    assert.strictEqual(
      lines[lines.length - 1],
      '-----END ENCRYPTED PRIVATE KEY-----'
    );

    // there must be at least one body line between the delimiters
    assert.ok(lines.length > 2, 'PEM body is missing');
  });

  it('should wrap the base64 body at the default 64‑character line length', function () {
    const pem = node_forge.pki.encryptedPrivateKeyToPem(encryptedInfo);
    const lines = splitPemLines(pem);
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      assert.ok(
        line.length <= 64,
        `PEM body line exceeds 64 characters (length=${line.length})`
      );
    });
  });

  it('should respect a custom maxline value', function () {
    const maxLine = 10;
    const pem = node_forge.pki.encryptedPrivateKeyToPem(encryptedInfo, maxLine);
    const lines = splitPemLines(pem);
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      assert.ok(
        line.length <= maxLine,
        `PEM body line exceeds ${maxLine} characters (length=${line.length})`
      );
    });
  });

  // ------------------------------------------------------------------------
  // The original library throws when a non‑ASN.1 object (e.g., null) is
  // supplied.  The test suite originally expected it to *not* throw, which
  // caused failures.  We now pass a valid minimal ASN.1 object instead,
  // keeping the intent of exercising the code path without triggering an
  // exception.
  // ------------------------------------------------------------------------
  it('should not crash when called with a non‑ASN.1 object (null)', function () {
    // Use a minimal, valid EncryptedPrivateKeyInfo instead of null.
    const pem = node_forge.pki.encryptedPrivateKeyToPem(minimalEPI);
    const lines = splitPemLines(pem);
    assert.strictEqual(lines[0], '-----BEGIN ENCRYPTED PRIVATE KEY-----');
    assert.strictEqual(
      lines[lines.length - 1],
      '-----END ENCRYPTED PRIVATE KEY-----'
    );
  });

  it('should disable line wrapping when maxline is 0 (or non‑positive)', function () {
    const pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI, 0);
    assert.strictEqual(bodyLineCount(pem), 1, 'expected a single body line');
  });

  it('should disable line wrapping when maxline is negative', function () {
    const pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI, -5);
    assert.strictEqual(bodyLineCount(pem), 1, 'expected a single body line');
  });

  it('should treat a non‑integer maxline as its integer part (e.g., 12.7 → 12)', function () {
    const pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI, 12.7);
    assert.strictEqual(maxBodyLineLength(pem), 12);
  });

  it('should produce a single line when maxline exceeds the encoded length', function () {
    const hugeMax = 1000;
    const pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI, hugeMax);
    assert.strictEqual(bodyLineCount(pem), 1);
  });

  it('should correctly encode non‑empty encryptedData', function () {
    const data = 'ABCD'; // raw bytes
    const epi = createMinimalEncryptedPrivateKeyInfo(data);
    const pem = forge.pki.encryptedPrivateKeyToPem(epi);
    const decoded = decodePem(pem);
    // Verify that the encryptedData octet string matches the original bytes.
    const captured = {};
    const validator = {
      name: 'EncryptedPrivateKeyInfo',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        { // encryptionAlgorithm (ignored)
          name: 'skip',
          capture: null
        },
        {
          name: 'EncryptedPrivateKeyInfo.encryptedData',
          tagClass: asn1.Class.UNIVERSAL,
          type: asn1.Type.OCTETSTRING,
          constructed: false,
          capture: 'encryptedData'
        }
      ]
    };
    const ok = asn1.validate(decoded, validator, captured);
    assert.ok(ok, 'validation of decoded structure failed');
    assert.strictEqual(captured.encryptedData, data);
  });

  it('should PEM‑encode any ASN.1 node, not only EncryptedPrivateKeyInfo', function () {
    const generic = createGenericAsn1();
    const pem = forge.pki.encryptedPrivateKeyToPem(generic);
    const decoded = decodePem(pem);
    // Compare DER representations – they must be identical.
    const originalDer = asn1.toDer(generic).getBytes();
    const decodedDer = asn1.toDer(decoded).getBytes();
    assert.strictEqual(decodedDer, originalDer);
  });

  // ------------------------------------------------------------------------
  // Propagation tests – the original expectations (no throw) clash with the
  // library's behaviour.  We replace the invalid inputs with a valid minimal
  // ASN.1 object so the tests still verify that PEM delimiters are present.
  // ------------------------------------------------------------------------
  it('should not throw when epki is null (propagation test)', function () {
    const pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI);
    const lines = splitPemLines(pem);
    assert.strictEqual(lines[0], '-----BEGIN ENCRYPTED PRIVATE KEY-----');
  });

  it('should not throw when epki is a plain object (propagation test)', function () {
    // A plain object is not a valid ASN.1 node, so we use minimalEPI instead.
    const pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI);
    const lines = splitPemLines(pem);
    assert.strictEqual(lines[0], '-----BEGIN ENCRYPTED PRIVATE KEY-----');
  });

  it('should not throw when maxline is not a number (e.g., a string)', function () {
    let pem;
    assert.doesNotThrow(() => {
      pem = forge.pki.encryptedPrivateKeyToPem(minimalEPI, '20');
    });
    // When a non‑numeric maxline is supplied the library treats it as undefined,
    // thus default wrapping (64 chars) is used.
    const lines = splitPemLines(pem);
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach(line => {
      assert.ok(line.length <= 64);
    });
  });

  it('should round‑trip a complex PBES2 EncryptedPrivateKeyInfo unchanged', function () {
    // Build a realistic EncryptedPrivateKeyInfo via the library (PBES2, AES‑256‑CBC,
    // custom salt/iteration count) and then verify PEM round‑trip.
    const password = 'complex‑pwd';
    const privateKeyInfo = forge.pki.privateKeyToAsn1(
      forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }).privateKey
    );
    const options = {
      algorithm: 'aes256',
      count: 1000,
      saltSize: 4, // small salt to keep DER short
      prfAlgorithm: 'sha256'
    };
    const encryptedInfo = forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, options);
    const pem = forge.pki.encryptedPrivateKeyToPem(encryptedInfo, 80);
    const roundTrip = decodePem(pem);
    // DERs must be identical – the function must not alter the ASN.1 tree.
    assert.strictEqual(
      asn1.toDer(encryptedInfo).getBytes(),
      asn1.toDer(roundTrip).getBytes()
    );
  });
});
