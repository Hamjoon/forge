/**
 * Mocha test suite for the `node-forge/lib/pkcs7asn1` module.
 *
 * The module does not export functions but a set of ASN.1 validator
 * objects that are used with `forge.asn1.validate`.  The tests below
 * verify that each validator:
 *
 * 1. Accepts a correctly‑formed ASN.1 structure.
 * 2. Rejects structures that violate the specification (missing required
 *    fields, wrong tag classes/types, etc.).
 * 3. Handles optional fields correctly (present or absent).
 *
 * The test file uses only built‑in Node modules (`assert`) and the
 * `node-forge` package.
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7asn1 = require('node-forge/lib/pkcs7asn1'); // the module under test
const asn1 = forge.asn1;

// -----------------------------------------------------------------------------
// Helper: create a simple OID node
function oidNode(value) {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, value);
}

// Helper: create a simple INTEGER node
function intNode(num) {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, String(num));
}

// Helper: create an OCTET STRING node
function octetStringNode(bytes) {
  // `bytes` can be a string; forge will treat it as a raw byte string.
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, bytes);
}

// Helper: wrap a node in a context‑specific [0] constructed tag
function contextSpecific0Constructed(child) {
  return asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [child]);
}

// Helper: wrap a node in a context‑specific [0] primitive tag (used by OpenSSL)
function contextSpecific0Primitive(bytes) {
  return asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, false, bytes);
}

// -----------------------------------------------------------------------------
// 1. contentInfoValidator
describe('contentInfoValidator', function () {
  it('should validate a ContentInfo with optional content present', function () {
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // contentType OID
        oidNode('1.2.840.113549.1.7.1'), // data
        // optional content [0] EXPLICIT ANY (we use an OCTET STRING)
        contextSpecific0Constructed(octetStringNode('hello'))
      ]
    );

    const result = asn1.validate(contentInfo, pkcs7asn1.contentInfoValidator);
    assert.strictEqual(result.result, true, JSON.stringify(result.errors, null, 2));
  });

  it('should validate a ContentInfo without the optional content', function () {
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1')
        // No content field – allowed because it is optional
      ]
    );

    const result = asn1.validate(contentInfo, pkcs7asn1.contentInfoValidator);
    assert.strictEqual(result.result, true);
  });

  it('should reject a ContentInfo with wrong tag for content', function () {
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1'),
        // Wrong: use a primitive context‑specific tag without wrapping OCTET STRING
        contextSpecific0Primitive('bad')
      ]
    );

    const result = asn1.validate(contentInfo, pkcs7asn1.contentInfoValidator);
    assert.strictEqual(result.result, false);
  });
});

// -----------------------------------------------------------------------------
// 2. encryptedContentInfoValidator
describe('encryptedContentInfoValidator', function () {
  const encAlgOid = oidNode('2.16.840.1.101.3.4.1.2'); // aes128-CBC for example

  it('should validate EncryptedContentInfo with the "standard" OCTET STRING wrapper', function () {
    const encryptedContentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // contentType OID
        oidNode('1.2.840.113549.1.7.1'),
        // contentEncryptionAlgorithm SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            encAlgOid,
            // parameters (IV) – just an OCTET STRING for test purposes
            octetStringNode('12345678')
          ]
        ),
        // encryptedContent [0] EXPLICIT OCTET STRING
        contextSpecific0Constructed(octetStringNode('ciphertext'))
      ]
    );

    const result = asn1.validate(encryptedContentInfo, pkcs7asn1.encryptedContentInfoValidator);
    assert.strictEqual(result.result, true);
  });

  it('should also accept OpenSSL style encryptedContent (primitive [0] without wrapper)', function () {
    const encryptedContentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1'),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            encAlgOid,
            octetStringNode('12345678')
          ]
        ),
        // OpenSSL style: context‑specific primitive containing the raw OCTET STRING bytes
        contextSpecific0Primitive('ciphertext')
      ]
    );

    const result = asn1.validate(encryptedContentInfo, pkcs7asn1.encryptedContentInfoValidator);
    assert.strictEqual(result.result, true);
  });

  it('should reject when encryptedContent field is missing (required)', function () {
    const encryptedContentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1'),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [encAlgOid, octetStringNode('12345678')]
        )
        // No encryptedContent at index 2
      ]
    );

    const result = asn1.validate(encryptedContentInfo, pkcs7asn1.encryptedContentInfoValidator);
    assert.strictEqual(result.result, false);
  });
});

// -----------------------------------------------------------------------------
// 3. envelopedDataValidator
describe('envelopedDataValidator', function () {
  const encAlgOid = oidNode('2.16.840.1.101.3.4.1.2');

  it('should validate a minimal EnvelopedData structure', function () {
    const envelopedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // Version INTEGER
        intNode(0),
        // RecipientInfos SET (empty set is allowed for test)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []),
        // EncryptedContentInfo (reuse validator from above)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode('1.2.840.113549.1.7.1'),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [encAlgOid, octetStringNode('IV')]
            ),
            contextSpecific0Constructed(octetStringNode('cipher'))
          ]
        )
      ]
    );

    const result = asn1.validate(envelopedData, pkcs7asn1.envelopedDataValidator);
    assert.strictEqual(result.result, true);
  });

  it('should reject when the version field is not an INTEGER', function () {
    const envelopedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // Wrong: version as OCTET STRING
        octetStringNode('0'),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []),
        // EncryptedContentInfo (valid)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode('1.2.840.113549.1.7.1'),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [encAlgOid, octetStringNode('IV')]
            ),
            contextSpecific0Constructed(octetStringNode('cipher'))
          ]
        )
      ]
    );

    const result = asn1.validate(envelopedData, pkcs7asn1.envelopedDataValidator);
    assert.strictEqual(result.result, false);
  });
});

// -----------------------------------------------------------------------------
// 4. encryptedDataValidator
describe('encryptedDataValidator', function () {
  const encAlgOid = oidNode('2.16.840.1.101.3.4.1.2');

  it('should validate a minimal EncryptedData structure', function () {
    const encryptedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0), // Version
        // EncryptedContentInfo (reuse same as above)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode('1.2.840.113549.1.7.1'),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [encAlgOid, octetStringNode('IV')]
            ),
            contextSpecific0Constructed(octetStringNode('cipher'))
          ]
        )
      ]
    );

    const result = asn1.validate(encryptedData, pkcs7asn1.encryptedDataValidator);
    assert.strictEqual(result.result, true);
  });

  it('should reject if encryptedContentInfo is missing', function () {
    const encryptedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0) // Version only, missing EncryptedContentInfo
      ]
    );

    const result = asn1.validate(encryptedData, pkcs7asn1.encryptedDataValidator);
    assert.strictEqual(result.result, false);
  });
});

// -----------------------------------------------------------------------------
// 5. signedDataValidator
describe('signedDataValidator', function () {
  const digestAlgOid = oidNode('1.3.14.3.2.26'); // SHA-1
  const sigAlgOid = oidNode('1.2.840.113549.1.1.5'); // sha1WithRSAEncryption

  // Helper that builds a minimal SignerInfo (used inside SignedData)
  function buildSignerInfo() {
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1), // version
        // issuerAndSerialNumber
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // issuer (empty SEQUENCE for simplicity)
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            intNode(12345) // serialNumber
          ]
        ),
        // digestAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            digestAlgOid,
            // parameter OPTIONAL – omitted
          ]
        ),
        // authenticatedAttributes – optional, omitted
        // digestEncryptionAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            sigAlgOid,
            // parameters OPTIONAL – omitted
          ]
        ),
        // encryptedDigest (signature)
        octetStringNode('signaturebytes'),
        // unauthenticatedAttributes – optional, omitted
      ]
    );
  }

  it('should validate a full SignedData with all optional fields present', function () {
    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1), // Version
        // DigestAlgorithms SET (contains one AlgorithmIdentifier)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [digestAlgOid, asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')]
            )
          ]
        ),
        // ContentInfo (reuse validator)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode('1.2.840.113549.1.7.1'),
            contextSpecific0Constructed(octetStringNode('payload'))
          ]
        ),
        // Certificates [0] OPTIONAL – we provide an empty SEQUENCE
        asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [])
        ]),
        // CRLs [1] OPTIONAL – omitted
        // SignerInfos SET with one SignerInfo
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [buildSignerInfo()]
        )
      ]
    );

    const result = asn1.validate(signedData, pkcs7asn1.signedDataValidator);
    assert.strictEqual(result.result, true);
  });

  it('should validate SignedData when optional fields (certificates, crls, signerInfos) are absent', function () {
    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []), // empty digestAlgorithms
        // Minimal ContentInfo without optional content
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode('1.2.840.113549.1.7.1')]
        )
        // No certificates, no crls, no signerInfos – all optional
      ]
    );

    const result = asn1.validate(signedData, pkcs7asn1.signedDataValidator);
    assert.strictEqual(result.result, true);
  });

  it('should reject SignedData with malformed SignerInfo (missing required encryptedDigest)', function () {
    // Build a SignerInfo that lacks the encryptedDigest field
    const badSignerInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            intNode(12345)
          ]
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [digestAlgOid]
        ),
        // digestEncryptionAlgorithm present
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [sigAlgOid]
        )
        // encryptedDigest missing!
      ]
    );

    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []), // empty digestAlgorithms
        // ContentInfo (minimal)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode('1.2.840.113549.1.7.1')]
        ),
        // SignerInfos SET with the bad SignerInfo
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, [badSignerInfo])
      ]
    );

    const result = asn1.validate(signedData, pkcs7asn1.signedDataValidator);
    assert.strictEqual(result.result, false);
  });
});

// -----------------------------------------------------------------------------
// 6. recipientInfoValidator
describe('recipientInfoValidator', function () {
  const keyEncAlgOid = oidNode('1.2.840.113549.1.1.1'); // rsaEncryption

  it('should validate a correct RecipientInfo structure', function () {
    const recipientInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0), // version
        // issuerAndSerial SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // issuer (empty for test)
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            intNode(9876) // serialNumber
          ]
        ),
        // keyEncryptionAlgorithm SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            keyEncAlgOid,
            // parameter OPTIONAL – omitted
          ]
        ),
        // encryptedKey OCTET STRING
        octetStringNode('encryptedKeyBytes')
      ]
    );

    const result = asn1.validate(recipientInfo, pkcs7asn1.recipientInfoValidator);
    assert.strictEqual(result.result, true);
  });

  it('should reject when encryptedKey is missing', function () {
    const recipientInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            intNode(9876)
          ]
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [keyEncAlgOid]
        )
        // No encryptedKey node
      ]
    );

    const result = asn1.validate(recipientInfo, pkcs7asn1.recipientInfoValidator);
    assert.strictEqual(result.result, false);
  });

  it('should reject when version is not an INTEGER', function () {
    const recipientInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // Wrong type for version
        octetStringNode('0'),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            intNode(9876)
          ]
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [keyEncAlgOid]
        ),
        octetStringNode('encryptedKeyBytes')
      ]
    );

    const result = asn1.validate(recipientInfo, pkcs7asn1.recipientInfoValidator);
    assert.strictEqual(result.result, false);
  });
});
