const assert = require('assert');
const forge = require('node-forge');
const pkcs7asn1 = require('node-forge/lib/pkcs7asn1');

const asn1 = forge.asn1;

/**
 * Helper that runs a validator on an ASN.1 object and returns the capture
 * map. If validation fails the function throws.
 */
function runValidator(validator, obj) {
  const capture = {};
  asn1.validate(obj, validator, capture);
  return capture;
}

/**
 * Creates a simple ContentInfo ASN.1 structure:
 *   SEQUENCE {
 *     OBJECT IDENTIFIER (contentType)
 *     [0] EXPLICIT OCTET STRING (content)   // optional
 *   }
 */
function createContentInfo(contentTypeOid, contentBytes) {
  const seq = [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
      asn1.oidToDer(contentTypeOid).getBytes())
  ];

  if (contentBytes !== undefined) {
    // explicit [0] wrapping an OCTET STRING
    const octet = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
      contentBytes);
    const explicit = asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [octet]);
    seq.push(explicit);
  }

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seq);
}

/**
 * Creates a minimal EncryptedContentInfo structure.
 * `useNested` determines whether the OCTET STRING is wrapped (the “other”
 * representation) or placed directly inside the context‑specific tag.
 */
function createEncryptedContentInfo(contentTypeOid, encryptedBytes, useNested) {
  const algOid = '1.2.840.113549.3.7'; // DES-EDE3-CBC (just an example)
  const alg = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    // algorithm OID
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
      asn1.oidToDer(algOid).getBytes()),
    // parameters (IV) – use a dummy OCTET STRING
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
      '\x00\x01\x02\x03\x04\x05\x06\x07')
  ]);

  const encryptedContent = useNested
    ? // [0] { OCTET STRING }
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          encryptedBytes)
      ])
    : // [0] OCTET STRING (raw)
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, false, encryptedBytes);

  const seq = [
    // contentType
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
      asn1.oidToDer(contentTypeOid).getBytes()),
    // contentEncryptionAlgorithm
    alg,
    // encryptedContent
    encryptedContent
  ];

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seq);
}

/**
 * Creates a very small RecipientInfo (empty issuer, dummy serial, etc.).
 */
function createRecipientInfo() {
  const issuer = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []); // empty issuer
  const serial = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    String.fromCharCode(0x01)); // serial = 1

  const issuerAndSerial = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
    [issuer, serial]);

  const encAlgOid = '1.2.840.113549.1.1.1'; // rsaEncryption
  const encAlg = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
      asn1.oidToDer(encAlgOid).getBytes())
    // No parameters (optional)
  ]);

  const encryptedKey = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
    '\xAA\xBB\xCC');

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
    [
      // version
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
        String.fromCharCode(0)), // version = 0
      // issuerAndSerialNumber
      issuerAndSerial,
      // keyEncryptionAlgorithm
      encAlg,
      // encryptedKey
      encryptedKey
    ]);
}

/**
 * Creates a very small SignerInfo structure.
 */
function createSignerInfo() {
  const version = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    String.fromCharCode(1));

  // issuer (empty) + serialNumber = 1
  const issuer = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
  const serial = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    String.fromCharCode(1));
  const issuerAndSerial = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
    [issuer, serial]);

  // digestAlgorithm (sha1)
  const sha1Oid = '1.3.14.3.2.26';
  const digestAlg = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
      asn1.oidToDer(sha1Oid).getBytes())
    // No parameters
  ]);

  // signatureAlgorithm (rsaEncryption)
  const rsaOid = '1.2.840.113549.1.1.1';
  const signatureAlg = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
      asn1.oidToDer(rsaOid).getBytes())
  ]);

  // encryptedDigest (just dummy bytes)
  const encryptedDigest = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
    '\xDE\xAD\xBE\xEF');

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
    [version, issuerAndSerial, digestAlg, signatureAlg, encryptedDigest]);
}

/**
 * Helper to build a SignedData structure with the minimal required fields.
 */
function createSignedData() {
  // Version = 1
  const version = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    String.fromCharCode(1));

  // DigestAlgorithms = SET OF (empty for test)
  const digestAlgos = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []);

  // ContentInfo (data) – empty content
  const contentInfo = createContentInfo('1.2.840.113549.1.7.1'); // id-data

  // SignerInfos = SET OF (single signer)
  const signerInfo = createSignerInfo();
  const signerInfos = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, [signerInfo]);

  // Assemble SignedData SEQUENCE
  const seq = [version, digestAlgos, contentInfo, signerInfos];
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seq);
}

/**
 * Helper to build an EnvelopedData structure.
 */
function createEnvelopedData() {
  // Version = 0
  const version = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    String.fromCharCode(0));

  // RecipientInfos = SET OF (single recipient)
  const recipientInfo = createRecipientInfo();
  const recipientInfos = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true,
    [recipientInfo]);

  // EncryptedContentInfo (use nested representation)
  const eci = createEncryptedContentInfo('1.2.840.113549.1.7.1', '\x11\x22\x33\x44', true);

  // Assemble EnvelopedData SEQUENCE (version, recipientInfos, encryptedContentInfo)
  const seq = [version, recipientInfos].concat(eci.value);
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seq);
}

/**
 * Helper to build an EncryptedData structure.
 */
function createEncryptedData() {
  // Version = 0
  const version = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    String.fromCharCode(0));

  // EncryptedContentInfo (non‑nested representation)
  const eci = createEncryptedContentInfo('1.2.840.113549.1.7.1', '\xAA\xBB\xCC\xDD', false);

  // Assemble EncryptedData SEQUENCE (version + encryptedContentInfo)
  const seq = [version].concat(eci.value);
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seq);
}

/* ==============================================================
   Begin Mocha test suite
   ============================================================== */
describe('node-forge pkcs7asn1 validators', function () {

  /* ------------------ ContentInfo ------------------ */
  describe('contentInfoValidator', function () {
    it('captures contentType and optional content', function () {
      const oid = '1.2.840.113549.1.7.1'; // id-data
      const contentBytes = 'Hello';
      const ci = createContentInfo(oid, contentBytes);
      const capture = runValidator(pkcs7asn1.contentInfoValidator, ci);
      assert.strictEqual(capture.contentType, oid);
      // content is captured as an ASN.1 object (the explicit [0] wrapper)
      assert.ok(capture.content);
      // The inner OCTET STRING should hold the original bytes
      const innerOctet = capture.content.value[0];
      assert.strictEqual(innerOctet.type, asn1.Type.OCTETSTRING);
      assert.strictEqual(innerOctet.value, contentBytes);
    });

    it('validates when optional content is omitted', function () {
      const oid = '1.2.840.113549.1.7.1';
      const ci = createContentInfo(oid);
      const capture = runValidator(pkcs7asn1.contentInfoValidator, ci);
      assert.strictEqual(capture.contentType, oid);
      assert.strictEqual(capture.content, undefined);
    });
  });

  /* ------------------ EncryptedContentInfo ------------------ */
  describe('encryptedContentInfoValidator', function () {
    it('captures fields and supports nested OCTET STRING representation', function () {
      const oid = '1.2.840.113549.1.7.1';
      const encrypted = '\xDE\xAD\xBE\xEF';
      const eci = createEncryptedContentInfo(oid, encrypted, true);
      const capture = runValidator(pkcs7asn1.encryptedContentInfoValidator, eci);
      assert.strictEqual(capture.contentType, oid);
      assert.strictEqual(capture.encAlgorithm, '1.2.840.113549.3.7'); // DES-EDE3-CBC
      // encParameter is captured as ASN.1 (the IV octet string)
      assert.ok(capture.encParameter);
      // encryptedContent is captured as the raw bytes (the OCTET STRING value)
      assert.strictEqual(capture.encryptedContent, encrypted);
      // encryptedContentAsn1 should be the explicit wrapper
      assert.ok(capture.encryptedContentAsn1);
    });

    it('captures fields and supports raw OCTET STRING representation (OpenSSL style)', function () {
      const oid = '1.2.840.113549.1.7.1';
      const encrypted = '\x01\x02\x03\x04';
      const eci = createEncryptedContentInfo(oid, encrypted, false);
      const capture = runValidator(pkcs7asn1.encryptedContentInfoValidator, eci);
      assert.strictEqual(capture.contentType, oid);
      assert.strictEqual(capture.encAlgorithm, '1.2.840.113549.3.7');
      assert.strictEqual(capture.encryptedContent, encrypted);
      // In this style there is no inner ASN.1 wrapper, so encryptedContentAsn1 is undefined
      assert.strictEqual(capture.encryptedContentAsn1, undefined);
    });
  });

  /* ------------------ EnvelopedData ------------------ */
  describe('envelopedDataValidator', function () {
    it('validates a minimal EnvelopedData structure', function () {
      const ed = createEnvelopedData();
      const capture = runValidator(pkcs7asn1.envelopedDataValidator, ed);
      assert.strictEqual(capture.version, 0);
      // recipientInfos captured as ASN.1 (SET)
      assert.ok(capture.recipientInfos);
      // encryptedContentInfo fields are also captured through concatenation
      // (the validator reuses encryptedContentInfoValidator)
      // The capture map should contain the same keys as encryptedContentInfoValidator
      assert.ok('encAlgorithm' in capture);
      assert.ok('encryptedContent' in capture);
    });
  });

  /* ------------------ EncryptedData ------------------ */
  describe('encryptedDataValidator', function () {
    it('validates a minimal EncryptedData structure', function () {
      const ed = createEncryptedData();
      const capture = runValidator(pkcs7asn1.encryptedDataValidator, ed);
      assert.strictEqual(capture.version, 0);
      assert.ok('encAlgorithm' in capture);
      assert.ok('encryptedContent' in capture);
    });
  });

  /* ------------------ RecipientInfo ------------------ */
  describe('recipientInfoValidator', function () {
    it('captures all fields of a RecipientInfo', function () {
      const ri = createRecipientInfo();
      const capture = runValidator(pkcs7asn1.recipientInfoValidator, ri);
      assert.strictEqual(capture.version, 0);
      assert.ok(capture.issuer); // ASN.1 of issuer (empty sequence)
      assert.strictEqual(capture.serial, 1);
      assert.strictEqual(capture.encAlgorithm, '1.2.840.113549.1.1.1');
      assert.ok(capture.encParameter === undefined); // optional, not present
      assert.strictEqual(capture.encKey, '\xAA\xBB\xCC');
    });
  });

  /* ------------------ SignerInfo ------------------ */
  describe('signerValidator', function () {
    it('captures digestAlgorithm and signature fields', function () {
      const si = createSignerInfo();
      const capture = runValidator(pkcs7asn1.signerValidator, si);
      // version is not captured (no capture property)
      assert.ok(capture.issuer); // capturedAsn1
      assert.strictEqual(capture.serial, 1);
      assert.strictEqual(capture.digestAlgorithm, '1.3.14.3.2.26'); // sha1
      assert.ok(capture.digestParameter === undefined); // optional
      // authenticatedAttributes are optional – not present
      assert.strictEqual(capture.authenticatedAttributes, undefined);
      // signatureAlgorithm captured as raw bytes (OID string)
      assert.strictEqual(capture.signatureAlgorithm, '1.2.840.113549.1.1.1');
      // signature captured as raw OCTET STRING bytes
      assert.strictEqual(capture.signature, '\xDE\xAD\xBE\xEF');
      // unauthenticatedAttributes optional – not present
      assert.strictEqual(capture.unauthenticatedAttributes, undefined);
    });
  });

  /* ------------------ SignedData ------------------ */
  describe('signedDataValidator', function () {
    it('validates a minimal SignedData with one SignerInfo', function () {
      const sd = createSignedData();
      const capture = runValidator(pkcs7asn1.signedDataValidator, sd);
      assert.strictEqual(capture.version, 1);
      // digestAlgorithms is capturedAsn1 (empty SET)
      assert.ok(capture.digestAlgorithms);
      // contentInfo captured via contentInfoValidator – we should have contentType
      assert.strictEqual(capture.contentType, '1.2.840.113549.1.7.1');
      // signerInfos captured as raw array (the SET value) – we only verify existence
      assert.ok(Array.isArray(capture.signerInfos));
      // The signerInfos entry itself is an ASN.1 SET, we can further validate one entry
      const signerSet = capture.signerInfos;
      assert.strictEqual(signerSet.length, 1);
      const signerCapture = runValidator(pkcs7asn1.signerValidator, signerSet[0]);
      assert.strictEqual(signerCapture.serial, 1);
      assert.strictEqual(signerCapture.digestAlgorithm, '1.3.14.3.2.26');
    });

    it('fails validation when required fields are missing', function () {
      // Build a SignedData without the mandatory version field
      const broken = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // omit version deliberately
        // DigestAlgorithms (empty)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []),
        // ContentInfo (minimal)
        createContentInfo('1.2.840.113549.1.7.1')
      ]);
      assert.throws(() => {
        asn1.validate(broken, pkcs7asn1.signedDataValidator, {});
      }, /validation/);
    });
  });
});
