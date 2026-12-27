/**
 * pkcs7asn1.test.js
 *
 * Comprehensive tests for the validators exported by
 * `node-forge/lib/pkcs7asn1`.
 *
 * The tests build minimal ASN.1 structures that satisfy each validator
 * and verify that `forge.asn1.validate` succeeds.  They also include a
 * few negative cases to ensure validation fails when the structure is
 * malformed.
 *
 * Run with Mocha:
 *   $ mocha pkcs7asn1.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7asn1 = require('node-forge/lib/pkcs7asn1');

const asn1 = forge.asn1;

/**
 * Helper that validates an ASN.1 object against a validator.
 * Returns the capture object (if validation succeeds) or throws.
 *
 * The forge API is `asn1.validate(obj, validator, capture)`.
 */
function validate(validator, obj) {
  const capture = {};
  // `asn1.validate` returns `true` on success and throws on failure.
  const ok = asn1.validate(obj, validator, capture);
  assert.ok(ok, 'validation should succeed');
  return capture;
}

/**
 * Helper that expects validation to fail.
 */
function expectFailure(validator, obj) {
  assert.throws(() => {
    asn1.validate(obj, validator, {});
  }, /validation failed|invalid/i);
}

/* ----------------------------------------------------------------------
 * ContentInfo validator
 * ---------------------------------------------------------------------- */
describe('pkcs7asn1.contentInfoValidator', () => {
  it('should validate a ContentInfo with optional content', () => {
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // contentType OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.2.840.113549.1.7.1' // id-data
        ),
        // [0] EXPLICIT OCTET STRING "hello"
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              'hello'
            )
          ]
        )
      ]
    );

    const capture = validate(pkcs7asn1.contentInfoValidator, contentInfo);
    assert.strictEqual(capture.contentType, '1.2.840.113549.1.7.1');
    // The raw captured ASN.1 node for the content is stored in `content`
    assert.ok(capture.content);
    // The captured content should be an OCTET STRING inside the context tag
    const inner = capture.content.value[0];
    assert.strictEqual(inner.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(inner.value, 'hello');
  });

  it('should validate a ContentInfo without optional content', () => {
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.2.840.113549.1.7.1'
        )
        // no [0] element
      ]
    );

    const capture = validate(pkcs7asn1.contentInfoValidator, contentInfo);
    assert.strictEqual(capture.contentType, '1.2.840.113549.1.7.1');
    assert.strictEqual(capture.content, undefined);
  });

  it('should reject a malformed ContentInfo (wrong tag)', () => {
    const bad = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET, // wrong type
      true,
      []
    );
    expectFailure(pkcs7asn1.contentInfoValidator, bad);
  });
});

/* ----------------------------------------------------------------------
 * EncryptedContentInfo validator
 * ---------------------------------------------------------------------- */
describe('pkcs7asn1.encryptedContentInfoValidator', () => {
  const validator = pkcs7asn1.encryptedContentInfoValidator;

  it('validates the normal OpenSSL style (wrapped OCTET STRING)', () => {
    const eci = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // contentType OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.2.840.113549.1.7.1'
        ),
        // contentEncryptionAlgorithm SEQUENCE { algorithm OID, parameter OCTETSTRING }
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '2.16.840.1.101.3.4.1.2' // aes128-CBC
            ),
            // parameter = IV OCTET STRING
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes('00112233445566778899aabbccddeeff')
            )
          ]
        ),
        // [0] EXPLICIT OCTET STRING encrypted data
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes('deadbeef')
            )
          ]
        )
      ]
    );

    const cap = validate(validator, eci);
    assert.strictEqual(cap.contentType, '1.2.840.113549.1.7.1');
    assert.strictEqual(cap.encAlgorithm, '2.16.840.1.101.3.4.1.2');
    // Parameter capture is the raw ASN.1 node
    assert.ok(cap.encParameter);
    assert.strictEqual(cap.encParameter.type, asn1.Type.OCTETSTRING);
    // Encrypted content capture
    assert.ok(cap.encryptedContent);
    // The captured node is the context‑specific wrapper
    const inner = cap.encryptedContent.value[0];
    assert.strictEqual(inner.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(inner.value, forge.util.hexToBytes('deadbeef'));
  });

  it('validates the OpenSSL “raw” style (no inner OCTET STRING)', () => {
    const eci = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.2.840.113549.1.7.1'
        ),
        // algorithm identifier (same as before)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '2.16.840.1.101.3.4.1.2'
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes('00112233445566778899aabbccddeeff')
            )
          ]
        ),
        // [0] IMPLICIT OCTET STRING (raw)
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          false, // not constructed – raw octet string
          forge.util.hexToBytes('cafebabe')
        )
      ]
    );

    const cap = validate(validator, eci);
    assert.strictEqual(cap.contentType, '1.2.840.113549.1.7.1');
    // encryptedContentAsn1 holds the raw bytes node
    assert.ok(cap.encryptedContent);
    // When not constructed, `value` holds a string (the raw bytes)
    assert.strictEqual(cap.encryptedContent.value, forge.util.hexToBytes('cafebabe'));
  });

  it('rejects missing contentType', () => {
    const bad = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // algorithm identifier (still present)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '2.16.840.1.101.3.4.1.2'
            )
          ]
        )
        // No contentType OID at position 0
      ]
    );
    expectFailure(validator, bad);
  });
});

/* ----------------------------------------------------------------------
 * EnvelopedData validator
 * ---------------------------------------------------------------------- */
describe('pkcs7asn1.envelopedDataValidator', () => {
  const validator = pkcs7asn1.envelopedDataValidator;

  it('validates a minimal EnvelopedData structure', () => {
    const enveloped = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version INTEGER
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0) // version 0
        ),
        // RecipientInfos SET (empty)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [] // empty set – acceptable for capture purposes
        ),
        // EncryptedContentInfo (reuse from previous test)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.7.1'
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OID,
                  false,
                  '2.16.840.1.101.3.4.1.2'
                ),
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  forge.util.hexToBytes('00112233445566778899aabbccddeeff')
                )
              ]
            ),
            // No encryptedContent – optional
          ]
        )
      ]
    );

    const cap = validate(validator, enveloped);
    // version capture
    assert.ok(cap.version);
    // recipientInfos capture should be the raw SET node
    assert.ok(cap.recipientInfos);
    assert.strictEqual(cap.recipientInfos.type, asn1.Type.SET);
  });

  it('rejects when EncryptedContentInfo is missing', () => {
    const bad = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0)
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          []
        )
        // EncryptedContentInfo omitted
      ]
    );
    expectFailure(validator, bad);
  });
});

/* ----------------------------------------------------------------------
 * EncryptedData validator
 * ---------------------------------------------------------------------- */
describe('pkcs7asn1.encryptedDataValidator', () => {
  const validator = pkcs7asn1.encryptedDataValidator;

  it('validates a minimal EncryptedData structure', () => {
    const encryptedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version INTEGER (0)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0)
        ),
        // EncryptedContentInfo (reuse minimal version)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.7.1'
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OID,
                  false,
                  '2.16.840.1.101.3.4.1.2'
                ),
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  forge.util.hexToBytes('00112233445566778899aabbccddeeff')
                )
              ]
            )
          ]
        )
      ]
    );

    const cap = validate(validator, encryptedData);
    assert.ok(cap.version);
  });

  it('rejects when version is not an INTEGER', () => {
    const bad = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version as OCTET STRING (wrong)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          ''
        ),
        // EncryptedContentInfo (still present)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.7.1'
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OID,
                  false,
                  '2.16.840.1.101.3.4.1.2'
                ),
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  ''
                )
              ]
            )
          ]
        )
      ]
    );
    expectFailure(validator, bad);
  });
});

/* ----------------------------------------------------------------------
 * RecipientInfo validator
 * ---------------------------------------------------------------------- */
describe('pkcs7asn1.recipientInfoValidator', () => {
  const validator = pkcs7asn1.recipientInfoValidator;

  it('validates a full RecipientInfo structure', () => {
    const recipientInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version INTEGER (0)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0)
        ),
        // issuerAndSerial SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // issuer (empty SEQUENCE for test)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              []
            ),
            // serialNumber INTEGER
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.INTEGER,
              false,
              String.fromCharCode(1) // serial = 1
            )
          ]
        ),
        // keyEncryptionAlgorithm SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID (RSAES‑OAEP)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.1.7'
            ),
            // optional parameter – NULL
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.NULL,
              false,
              ''
            )
          ]
        ),
        // encryptedKey OCTET STRING
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          forge.util.hexToBytes('deadbeef')
        )
      ]
    );

    const cap = validate(validator, recipientInfo);
    assert.ok(cap.version);
    assert.ok(cap.issuer);
    assert.strictEqual(cap.serial, String.fromCharCode(1));
    assert.strictEqual(cap.encAlgorithm, '1.2.840.113549.1.1.7');
    assert.ok(cap.encParameter);
    assert.strictEqual(cap.encKey, forge.util.hexToBytes('deadbeef'));
  });

  it('rejects when required fields are missing', () => {
    // Missing keyEncryptionAlgorithm
    const bad = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0)
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              []
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.INTEGER,
              false,
              String.fromCharCode(1)
            )
          ]
        ),
        // No keyEncryptionAlgorithm, directly encryptedKey
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          ''
        )
      ]
    );
    expectFailure(validator, bad);
  });
});

/* ----------------------------------------------------------------------
 * SignerInfo validator (internal, but exercised via SignedData)
 * ---------------------------------------------------------------------- */
describe('pkcs7asn1.signedDataValidator (including SignerInfo)', () => {
  const validator = pkcs7asn1.signedDataValidator;

  it('validates a SignedData structure with a single SignerInfo', () => {
    // Helper: create a minimal SignerInfo
    const signerInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version INTEGER
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(1)
        ),
        // issuerAndSerialNumber
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // issuer (empty)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              []
            ),
            // serialNumber INTEGER
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.INTEGER,
              false,
              String.fromCharCode(5)
            )
          ]
        ),
        // digestAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID (sha256)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '2.16.840.1.101.3.4.2.1'
            )
            // parameter omitted (optional)
          ]
        ),
        // [0] authenticatedAttributes – we omit (optional)
        // signatureAlgorithm (digestEncryptionAlgorithm)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID (rsaEncryption)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.1.1'
            )
          ]
        ),
        // encryptedDigest (signature)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          forge.util.hexToBytes('abcd')
        )
        // unauthenticatedAttributes omitted
      ]
    );

    // Build SignedData
    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // Version INTEGER (1)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(1)
        ),
        // DigestAlgorithms SET (single algorithm identifier)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [
            // AlgorithmIdentifier SEQUENCE
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OID,
                  false,
                  '2.16.840.1.101.3.4.2.1' // sha256
                )
                // No parameters
              ]
            )
          ]
        ),
        // contentInfo (reuse simple ContentInfo with data OID)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.7.1' // id-data
            )
          ]
        ),
        // Certificates [0] OPTIONAL – omitted for this test
        // CRLs [1] OPTIONAL – omitted
        // SignerInfos SET containing our single signerInfo
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [signerInfo]
        )
      ]
    );

    const cap = validate(validator, signedData);
    assert.ok(cap.version);
    assert.ok(cap.digestAlgorithms);
    assert.ok(cap.contentType); // captured from embedded contentInfo
    assert.ok(cap.signerInfos);
    // signerInfos capture is an array of captured objects (one per signer)
    assert.strictEqual(Array.isArray(cap.signerInfos), true);
    // The validator only captures the raw SET node; detailed fields are inside the SignerInfo validator.
    // Ensure the captured Set contains the signerInfo node we supplied.
    const capturedSet = cap.signerInfos;
    assert.strictEqual(capturedSet.type, asn1.Type.SET);
    assert.strictEqual(capturedSet.value.length, 1);
    // Basic sanity: the inner node should be a SEQUENCE (SignerInfo)
    assert.strictEqual(capturedSet.value[0].type, asn1.Type.SEQUENCE);
  });

  it('rejects SignedData when mandatory fields are missing', () => {
    // Missing DigestAlgorithms SET
    const bad = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(1)
        ),
        // No DigestAlgorithms
        // contentInfo (still present)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              '1.2.840.113549.1.7.1'
            )
          ]
        )
      ]
    );
    expectFailure(validator, bad);
  });
});
