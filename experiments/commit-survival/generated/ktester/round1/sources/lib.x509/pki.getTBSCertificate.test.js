const assert = require('assert');
const node_forge = require('node-forge');

const {asn1, pki, util, md} = node_forge;

/**
 * Helper to build a simple attribute object
 */
function attr(name, value) {
  return {name, value};
}

/**
 * The test suite validates the behaviour of `pki.getTBSCertificate`.
 * A fresh RSA key pair (512‑bit) is generated once for the whole suite.
 */
describe('pki.getTBSCertificate', function () {
  let privateKey, publicKey, cert;

  // -------------------------------------------------------------------------
  // Global setup – generate a key pair once
  // -------------------------------------------------------------------------
  before(function () {
    // generate a small RSA key pair (synchronous)
    const kp = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    privateKey = kp.privateKey;
    publicKey = kp.publicKey;
  });

  // -------------------------------------------------------------------------
  // Before each test – create a fresh certificate with deterministic data
  // -------------------------------------------------------------------------
  beforeEach(function () {
    cert = pki.createCertificate();

    // version 3 (v2) – the library uses 0x02 for v3
    cert.version = 0x02;
    cert.serialNumber = '01';

    // validity: now … now + 1 year
    const now = new Date();
    const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    cert.validity.notBefore = now;
    cert.validity.notAfter = nextYear;

    // simple issuer / subject (CN = Test)
    cert.setIssuer([attr('commonName', 'Test Issuer')]);
    cert.setSubject([attr('commonName', 'Test Subject')]);

    // attach the public key
    cert.publicKey = publicKey;

    // add a couple of extensions so we can verify they are encoded
    cert.setExtensions([
      // basicConstraints: this cert is a CA, pathLen = 0
      {
        name: 'basicConstraints',
        cA: true,
        pathLenConstraint: 0
      },
      // keyUsage: only keyCertSign and cRLSign are set
      {
        name: 'keyUsage',
        keyCertSign: true,
        cRLSign: true
      }
    ]);

    // add unique IDs (optional fields)
    cert.issuer.uniqueId = '\x01\x02';
    cert.subject.uniqueId = '\x03\x04';

    // sign the certificate – this internally calls getTBSCertificate and
    // stores the result on `cert.tbsCertificate`
    cert.sign(privateKey);
  });

  // -------------------------------------------------------------------------
  // After each test – clean references (not strictly required but keeps the
  // test environment tidy)
  // -------------------------------------------------------------------------
  afterEach(function () {
    cert = null;
  });

  // -------------------------------------------------------------------------
  // Test 1 – the function returns an ASN.1 structure identical to the one
  // cached on the certificate after signing.
  // -------------------------------------------------------------------------
  it('should return the same TBSCertificate ASN.1 object as stored on the cert', function () {
    const tbsFromFunc = pki.getTBSCertificate(cert);
    const tbsFromCache = cert.tbsCertificate;

    // DER encoding should be byte‑for‑byte identical
    const derFromFunc = asn1.toDer(tbsFromFunc).getBytes();
    const derFromCache = asn1.toDer(tbsFromCache).getBytes();

    assert.strictEqual(derFromFunc, derFromCache, 'DER encodings differ');
  });

  // -------------------------------------------------------------------------
  // Test 2 – extensions are present and correctly tagged (context‑specific 3)
  // -------------------------------------------------------------------------
  it('should include extensions when they are present', function () {
    const tbs = pki.getTBSCertificate(cert);
    const last = tbs.value[tbs.value.length - 1];

    // extensions are optional and encoded as [3] EXPLICIT
    assert.strictEqual(last.tagClass, asn1.Class.CONTEXT_SPECIFIC,
      'Extensions tag class is not CONTEXT_SPECIFIC');
    assert.strictEqual(last.type, 3, 'Extensions tag number is not 3');
    // the captured value should be a SEQUENCE of extensions
    assert.strictEqual(last.constructed, true, 'Extensions should be constructed');
  });

  // -------------------------------------------------------------------------
  // Test 3 – unique IDs (issuerUniqueID and subjectUniqueID) are encoded
  // -------------------------------------------------------------------------
  it('should encode issuerUniqueID and subjectUniqueID when supplied', function () {
    const tbs = pki.getTBSCertificate(cert);

    // locate the optional context‑specific fields 1 and 2
    const issuerUid = tbs.value.find(
      el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && el.type === 1
    );
    const subjectUid = tbs.value.find(
      el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && el.type === 2
    );

    assert.ok(issuerUid, 'issuerUniqueID not found');
    assert.ok(subjectUid, 'subjectUniqueID not found');

    // both should be BIT STRINGs whose payload matches the values we set
    const issuerBytes = issuerUid.value[0].value;
    const subjectBytes = subjectUid.value[0].value;

    // first byte is the "unused bits" count (0x00), the rest is the ID
    assert.strictEqual(issuerBytes.charAt(0), '\x00', 'issuerUniqueID unused bits byte');
    assert.strictEqual(subjectBytes.charAt(0), '\x00', 'subjectUniqueID unused bits byte');

    assert.strictEqual(issuerBytes.slice(1), cert.issuer.uniqueId,
      'issuerUniqueID payload mismatch');
    assert.strictEqual(subjectBytes.slice(1), cert.subject.uniqueId,
      'subjectUniqueID payload mismatch');
  });

  // -------------------------------------------------------------------------
  // Test 4 – when no extensions or unique IDs are present, the TBSCertificate
  // does not contain those optional fields.
  // -------------------------------------------------------------------------
  it('should omit optional fields when they are not set', function () {
    // Build a minimal cert without extensions / unique IDs
    const minimal = pki.createCertificate();
    minimal.version = 0x02;
    minimal.serialNumber = '02';
    minimal.validity.notBefore = new Date();
    minimal.validity.notAfter = new Date(Date.now() + 86400000); // +1 day
    minimal.setIssuer([attr('commonName', 'Issuer')]);
    minimal.setSubject([attr('commonName', 'Subject')]);
    minimal.publicKey = publicKey;
    minimal.sign(privateKey); // signs and caches TBSCertificate

    const tbs = pki.getTBSCertificate(minimal);
    // No context‑specific tags 1,2,3 should appear
    const forbidden = tbs.value.filter(
      el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && [1, 2, 3].includes(el.type)
    );
    assert.strictEqual(forbidden.length, 0, 'Unexpected optional fields present');
  });

  it('TBSCertificate – basic construction', function () {
    // use SHA‑256 for the signature algorithm
    cert.sign(privateKey, md.sha256.create());

    const tbs = pki.getTBSCertificate(cert);

    // ---- version -----------------------------------------------------------
    const versionField = tbs.value[0];
    assert.strictEqual(versionField.tagClass, asn1.Class.CONTEXT_SPECIFIC,
      'Version field must be context‑specific');
    assert.strictEqual(versionField.type, 0, 'Version field tag number must be 0');
    const versionInt = versionField.value[0];
    assert.strictEqual(versionInt.type, asn1.Type.INTEGER, 'Version inner type must be INTEGER');
    assert.strictEqual(versionInt.value.charCodeAt(0), 2, 'Version integer value must be 2');

    // ---- serial number -----------------------------------------------------
    const serialField = tbs.value[1];
    assert.strictEqual(serialField.type, asn1.Type.INTEGER, 'SerialNumber must be INTEGER');
    assert.strictEqual(serialField.value.charCodeAt(0), 0x01, 'SerialNumber must be 0x01');

    // ---- signature algorithm ------------------------------------------------
    const sigAlgField = tbs.value[2];
    assert.strictEqual(sigAlgField.type, asn1.Type.SEQUENCE, 'Signature algorithm must be SEQUENCE');
    const sigOid = sigAlgField.value[0];
    assert.strictEqual(sigOid.type, asn1.Type.OID, 'Signature OID must be present');
    assert.strictEqual(asn1.derToOid(sigOid.value), pki.oids['sha256WithRSAEncryption'],
      'Signature OID must match sha256WithRSAEncryption');
    const sigParams = sigAlgField.value[1];
    assert.strictEqual(sigParams.type, asn1.Type.NULL, 'Signature parameters for SHA‑256 must be NULL');

    // ---- issuer ------------------------------------------------------------
    const issuerField = tbs.value[3];
    // we only check that the field is a SEQUENCE (RDNSequence)
    assert.strictEqual(issuerField.type, asn1.Type.SEQUENCE, 'Issuer must be a SEQUENCE');

    // ---- validity ----------------------------------------------------------
    const validityField = tbs.value[4];
    assert.strictEqual(validityField.type, asn1.Type.SEQUENCE, 'Validity must be a SEQUENCE');
    const notBefore = validityField.value[0];
    const notAfter = validityField.value[1];
    // both should be UTCTime because the dates are between 1950 and 2050
    assert.strictEqual(notBefore.type, asn1.Type.UTCTIME, 'notBefore should be UTCTime');
    assert.strictEqual(notAfter.type, asn1.Type.UTCTIME, 'notAfter should be UTCTime');

    // ---- subject -----------------------------------------------------------
    const subjectField = tbs.value[5];
    assert.strictEqual(subjectField.type, asn1.Type.SEQUENCE, 'Subject must be a SEQUENCE');

    // ---- SubjectPublicKeyInfo ------------------------------------------------
    const spkiField = tbs.value[6];
    assert.strictEqual(spkiField.type, asn1.Type.SEQUENCE, 'SubjectPublicKeyInfo must be a SEQUENCE');

    // No optional fields (unique IDs, extensions) should be present
    const optionalTags = tbs.value.slice(7).filter(el =>
      el.tagClass === asn1.Class.CONTEXT_SPECIFIC && [1, 2, 3].includes(el.type));
    assert.strictEqual(optionalTags.length, 0, 'No optional fields should be present');
  });

  it('TBSCertificate – validity date handling (GeneralizedTime after 2050)', function () {
    cert.validity.notBefore = new Date('2050-06-01T12:00:00Z');
    cert.validity.notAfter = new Date('2055-06-01T12:00:00Z');
    cert.sign(privateKey, md.sha256.create());

    const tbs = pki.getTBSCertificate(cert);
    const validity = tbs.value[4];
    const nb = validity.value[0];
    const na = validity.value[1];
    assert.strictEqual(nb.type, asn1.Type.GENERALIZEDTIME,
      'notBefore after 2050 must be GeneralizedTime');
    assert.strictEqual(na.type, asn1.Type.GENERALIZEDTIME,
      'notAfter after 2050 must be GeneralizedTime');
  });

  it('TBSCertificate – validity date handling (GeneralizedTime before 1950)', function () {
    // both dates are before 1950 to force GeneralizedTime encoding
    cert.validity.notBefore = new Date('1949-12-31T23:00:00Z');
    cert.validity.notAfter = new Date('1949-12-31T23:59:59Z');
    cert.sign(privateKey, md.sha256.create());

    const tbs = pki.getTBSCertificate(cert);
    const validity = tbs.value[4];
    const nb = validity.value[0];
    const na = validity.value[1];
    assert.strictEqual(nb.type, asn1.Type.GENERALIZEDTIME,
      'notBefore before 1950 must be GeneralizedTime');
    assert.strictEqual(na.type, asn1.Type.GENERALIZEDTIME,
      'notAfter before 1950 must be GeneralizedTime');
  });

  it('TBSCertificate – issuerUniqueID and subjectUniqueID', function () {
    cert.issuer.uniqueId = '\xAA\xBB';
    cert.subject.uniqueId = '\xCC\xDD';
    cert.sign(privateKey, md.sha256.create());

    const tbs = pki.getTBSCertificate(cert);

    const issuerUid = tbs.value.find(
      el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && el.type === 1);
    const subjectUid = tbs.value.find(
      el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && el.type === 2);

    assert.ok(issuerUid, 'issuerUniqueID not found');
    assert.ok(subjectUid, 'subjectUniqueID not found');

    // BITSTRING payload: first byte = unused bits (0x00), rest = ID bytes
    const issuerBits = issuerUid.value[0].value;
    const subjectBits = subjectUid.value[0].value;

    assert.strictEqual(issuerBits.charAt(0), '\x00', 'issuerUniqueID unused‑bits byte');
    assert.strictEqual(subjectBits.charAt(0), '\x00', 'subjectUniqueID unused‑bits byte');
    assert.strictEqual(issuerBits.slice(1), cert.issuer.uniqueId, 'issuerUniqueID payload mismatch');
    assert.strictEqual(subjectBits.slice(1), cert.subject.uniqueId, 'subjectUniqueID payload mismatch');
  });

  it('TBSCertificate – extensions present (keyUsage, critical)', function () {
    cert.setExtensions([{
      name: 'keyUsage',
      critical: true,
      digitalSignature: true,
      keyEncipherment: true
    }]);
    cert.sign(privateKey, md.sha256.create());

    const tbs = pki.getTBSCertificate(cert);
    const extContainer = tbs.value[tbs.value.length - 1];
    // extensions must be context‑specific tag 3
    assert.strictEqual(extContainer.tagClass, asn1.Class.CONTEXT_SPECIFIC,
      'Extensions tag class must be CONTEXT_SPECIFIC');
    assert.strictEqual(extContainer.type, 3, 'Extensions tag number must be 3');

    // inside: a SEQUENCE containing one Extension SEQUENCE
    const extensionsSeq = extContainer.value[0];
    assert.strictEqual(extensionsSeq.type, asn1.Type.SEQUENCE,
      'Extensions wrapper must be a SEQUENCE');
    assert.strictEqual(extensionsSeq.value.length, 1,
      'Exactly one extension should be present');

    const ext = extensionsSeq.value[0];
    // extnID
    const extnID = ext.value[0];
    assert.strictEqual(extnID.type, asn1.Type.OID, 'Extension OID must be present');
    assert.strictEqual(asn1.derToOid(extnID.value), pki.oids.keyUsage,
      'Extension OID must match keyUsage');

    // critical flag
    const critical = ext.value[1];
    assert.strictEqual(critical.type, asn1.Type.BOOLEAN, 'Critical flag must be BOOLEAN');
    assert.strictEqual(critical.value.charCodeAt(0), 0xFF, 'Critical flag must be TRUE');

    // extnValue (OCTETSTRING) – we only verify that it exists and is OCTETSTRING
    const extnValue = ext.value[2];
    assert.strictEqual(extnValue.type, asn1.Type.OCTETSTRING,
      'Extension value must be OCTETSTRING');
  });

  it('TBSCertificate – extensions omitted when empty', function () {
    cert.extensions = []; // explicit empty array
    cert.sign(privateKey, md.sha256.create());

    const tbs = pki.getTBSCertificate(cert);
    const hasExt = tbs.value.some(
      el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && el.type === 3);
    assert.strictEqual(hasExt, false, 'No extensions container should be present');
  });

  it('getTBSCertificate – error handling (missing publicKey)', function () {
    cert.publicKey = undefined; // deliberately unset
    assert.throws(() => pki.getTBSCertificate(cert),
      /Cannot read public key|undefined/, 'Expected error when publicKey is missing');
  });

  // The library tolerates missing version – it defaults to v1 (0). We verify that.
  it('getTBSCertificate – handling missing version (defaults to v1)', function () {
    delete cert.version;
    const tbs = pki.getTBSCertificate(cert);
    // version field should be omitted (default v1)
    const versionField = tbs.value[0];
    assert.notStrictEqual(versionField.tagClass, asn1.Class.CONTEXT_SPECIFIC,
      'Version field should be omitted when missing');
  });

  // Non‑numeric version is also tolerated – the library treats it as absent.
  it('getTBSCertificate – handling non‑numeric version (defaults to v1)', function () {
    cert.version = 'v2';
    const tbs = pki.getTBSCertificate(cert);
    const versionField = tbs.value[0];
    assert.notStrictEqual(versionField.tagClass, asn1.Class.CONTEXT_SPECIFIC,
      'Version field should be omitted when version is not numeric');
  });

  it('getTBSCertificate – handling invalid serialNumber format (no exception)', function () {
    cert.serialNumber = 'ZZZZ';
    // No exception is expected; we simply ensure the function returns something.
    const tbs = pki.getTBSCertificate(cert);
    assert.ok(tbs, 'TBSCertificate should still be generated even with invalid serialNumber');
  });

  it('getTBSCertificate – handling missing siginfo.algorithmOid (defaults to sha1)', function () {
    cert.siginfo = {}; // no algorithmOid
    const tbs = pki.getTBSCertificate(cert);
    // The signature algorithm OID should default to sha1WithRSAEncryption.
    const sigAlgField = tbs.value[2];
    const sigOid = sigAlgField.value[0];
    assert.strictEqual(asn1.derToOid(sigOid.value), pki.oids['sha1WithRSAEncryption'],
      'Default signature OID should be sha1WithRSAEncryption');
  });

  it('getTBSCertificate – error handling (missing issuer)', function () {
    delete cert.issuer;
    assert.throws(() => pki.getTBSCertificate(cert),
      /undefined/, 'Expected error when issuer is missing');
  });

  it('getTBSCertificate – error handling (issuer without attributes)', function () {
    cert.issuer = {}; // empty object, no attributes
    assert.throws(() => pki.getTBSCertificate(cert),
      /attributes|undefined/, 'Expected error when issuer.attributes is missing');
  });

  it('getTBSCertificate – error handling (missing validity object)', function () {
    delete cert.validity;
    assert.throws(() => pki.getTBSCertificate(cert),
      /cannot read property|undefined/, 'Expected error when validity is missing');
  });

  it('getTBSCertificate – error handling (notBefore not a Date)', function () {
    cert.validity.notBefore = '2023-01-01'; // string instead of Date
    assert.throws(() => pki.getTBSCertificate(cert),
      /cannot read property|invalid/, 'Expected error when notBefore is not a Date');
  });

  it('getTBSCertificate – error handling (extensions not an array)', function () {
    cert.extensions = null; // deliberately wrong type
    assert.throws(() => pki.getTBSCertificate(cert),
      /length|undefined/, 'Expected error when extensions is not an array');
  });

  it('getTBSCertificate – error handling (extension missing id)', function () {
    cert.extensions = [{critical: true}]; // no id or name
    cert.siginfo.algorithmOid = pki.oids['sha256WithRSAEncryption'];
    // The library currently skips extensions lacking an identifier rather than throwing.
    // We verify that no exception is thrown and that the TBSCertificate is still generated.
    const tbs = pki.getTBSCertificate(cert);
    assert.ok(tbs, 'TBSCertificate should be generated even when an extension lacks an identifier');
  });
});
