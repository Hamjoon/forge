/**
 * Mocha test suite for lib/pkcs7asn1.js (node-forge)
 *
 * The tests cover:
 *   – typical valid structures for each validator
 *   – edge cases (optional fields omitted, OpenSSL‑style encrypted content)
 *   – error scenarios (missing required fields, wrong tag classes/types)
 *
 * Run with:  mocha pkcs7asn1.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7asn1 = require('node-forge/lib/pkcs7asn1');
const asn1 = forge.asn1;

/**
 * Helper: convert a hex string to a binary string (node-forge works with binary strings)
 */
function hexToBytes(hex) {
  return Buffer.from(hex, 'hex').toString('binary');
}

/**
 * Helper: create a minimal INTEGER node with the given numeric value.
 * For simplicity we only need values 0‑255 in the tests.
 */
function intNode(value) {
  // Encode as a single byte big‑endian integer
  const byte = String.fromCharCode(value & 0xff);
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, byte);
}

/**
 * Helper: create an OCTET STRING node from a hex string.
 */
function octetStringNode(hex) {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, hexToBytes(hex));
}

/**
 * Helper: create a generic OBJECT IDENTIFIER node.
 */
function oidNode(oid) {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oid);
}

/**
 * Helper: create an empty SET node (used for optional empty collections).
 */
function emptySetNode() {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []);
}

/**
 * Helper: create an empty SEQUENCE node (used for optional empty collections).
 */
function emptySequenceNode() {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
}

/* -------------------------------------------------------------------------- */
/*                     CONTENTINFO VALIDATOR TESTS                           */
/* -------------------------------------------------------------------------- */
describe('contentInfoValidator', () => {
  it('should validate a ContentInfo with both contentType and content', () => {
    const content = emptySequenceNode(); // dummy ANY content
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1'), // id-data
        // [0] EXPLICIT ANY
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [content]
        )
      ]
    );

    const capture = {};
    const valid = asn1.validate(contentInfo, pkcs7asn1.contentInfoValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.contentType, '1.2.840.113549.1.7.1');
    // content captured as ASN.1 object
    assert.deepStrictEqual(capture.content, content);
  });

  it('should validate a ContentInfo without the optional content field', () => {
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1')
        // no [0] OPTIONAL field
      ]
    );

    const capture = {};
    const valid = asn1.validate(contentInfo, pkcs7asn1.contentInfoValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.contentType, '1.2.840.113549.1.7.1');
    assert.strictEqual(capture.content, undefined);
  });

  it('should reject a ContentInfo where the content tag is not CONTEXT_SPECIFIC[0]', () => {
    const wrongContent = oidNode('1.2.3'); // not a context‑specific tag
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1'),
        wrongContent
      ]
    );

    assert.throws(() => {
      asn1.validate(contentInfo, pkcs7asn1.contentInfoValidator);
    }, /invalid tag/);
  });
});

/* -------------------------------------------------------------------------- */
/*               ENCRYPTEDCONTENTINFO VALIDATOR TESTS                         */
/* -------------------------------------------------------------------------- */
describe('encryptedContentInfoValidator', () => {
  const encAlgOid = '2.16.840.1.101.3.4.1.2'; // aes128-CBC

  it('should validate with encryptedContent wrapped in an OCTET STRING (standard)', () => {
    const encryptedOctet = octetStringNode('deadbeef');
    const encryptedContent = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      0,
      true,
      [encryptedOctet] // inner OCTET STRING
    );

    const eci = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode('1.2.840.113549.1.7.1'), // contentType = data
        // contentEncryptionAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(encAlgOid),
            // parameters = IV (just dummy 8‑byte value)
            octetStringNode('0102030405060708')
          ]
        ),
        encryptedContent
      ]
    );

    const capture = {};
    const valid = asn1.validate(eci, pkcs7asn1.encryptedContentInfoValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.contentType, '1.2.840.113549.1.7.1');
    assert.strictEqual(capture.encAlgorithm, encAlgOid);
    // encryptedContent captured as binary string (the raw bytes of the OCTET STRING)
    assert.strictEqual(capture.encryptedContent, hexToBytes('deadbeef'));
    // captured ASN.1 object for the inner OCTET STRING
    assert.deepStrictEqual(capture.encryptedContentAsn1, encryptedOctet);
  });

  it('should validate OpenSSL style encryptedContent (no inner OCTET STRING)', () => {
    // OpenSSL emits [0] IMPLICIT OCTET STRING directly
    const encryptedContent = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      0,
      false,
      hexToBytes('cafebabe')
    );

    const eci = asn1.create(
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
            oidNode(encAlgOid),
            octetStringNode('1122334455667788')
          ]
        ),
        encryptedContent
      ]
    );

    const capture = {};
    const valid = asn1.validate(eci, pkcs7asn1.encryptedContentInfoValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.encryptedContent, hexToBytes('cafebabe'));
    // When the content is implicit, captureAsn1 is undefined (no inner node)
    assert.strictEqual(capture.encryptedContentAsn1, undefined);
  });

  it('should reject when contentType is missing', () => {
    const eci = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // missing first OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(encAlgOid),
            octetStringNode('0011223344556677')
          ]
        ),
        // encryptedContent present
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [octetStringNode('aabbcc')]
        )
      ]
    );

    assert.throws(() => {
      asn1.validate(eci, pkcs7asn1.encryptedContentInfoValidator);
    }, /invalid tag/);
  });
});

/* -------------------------------------------------------------------------- */
/*                     ENVELOPEDDATA VALIDATOR TESTS                           */
/* -------------------------------------------------------------------------- */
describe('envelopedDataValidator', () => {
  const encAlgOid = '2.16.840.1.101.3.4.1.2';

  it('should validate a minimal EnvelopedData structure (empty RecipientInfos)', () => {
    const recipientInfos = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [] // empty set – allowed by the spec
    );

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
            oidNode(encAlgOid),
            octetStringNode('0102030405060708')
          ]
        ),
        // encryptedContent (implicit OCTET STRING)
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          false,
          hexToBytes('dead')
        )
      ]
    );

    const envelopedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0), // version
        recipientInfos,
        encryptedContentInfo
      ]
    );

    const capture = {};
    const valid = asn1.validate(envelopedData, pkcs7asn1.envelopedDataValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.version, 0);
    // recipientInfos captured as ASN.1 object
    assert.deepStrictEqual(capture.recipientInfos, recipientInfos);
  });

  it('should reject when version is not an INTEGER', () => {
    const badVersion = oidNode('1.2.3'); // wrong type
    const recipientInfos = emptySetNode();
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
            oidNode(encAlgOid),
            octetStringNode('0102030405060708')
          ]
        ),
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          false,
          hexToBytes('00')
        )
      ]
    );

    const envelopedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        badVersion,
        recipientInfos,
        encryptedContentInfo
      ]
    );

    assert.throws(() => {
      asn1.validate(envelopedData, pkcs7asn1.envelopedDataValidator);
    }, /invalid tag/);
  });
});

/* -------------------------------------------------------------------------- */
/*                     ENCRYPTEDDATA VALIDATOR TESTS                           */
/* -------------------------------------------------------------------------- */
describe('encryptedDataValidator', () => {
  const encAlgOid = '2.16.840.1.101.3.4.1.2';

  it('should validate a minimal EncryptedData structure', () => {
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
            oidNode(encAlgOid),
            octetStringNode('1122334455667788')
          ]
        ),
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          false,
          hexToBytes('beef')
        )
      ]
    );

    const encryptedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0), // version
        encryptedContentInfo
      ]
    );

    const capture = {};
    const valid = asn1.validate(encryptedData, pkcs7asn1.encryptedDataValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.version, 0);
  });

  it('should reject when encryptedContentInfo is missing', () => {
    const encryptedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0) // version only
        // missing encryptedContentInfo
      ]
    );

    assert.throws(() => {
      asn1.validate(encryptedData, pkcs7asn1.encryptedDataValidator);
    }, /invalid tag/);
  });
});

/* -------------------------------------------------------------------------- */
/*                         SIGNERINFO VALIDATOR TESTS                         */
/* -------------------------------------------------------------------------- */
describe('signerValidator', () => {
  const digestAlgOid = '1.3.14.3.2.26'; // SHA‑1
  const sigAlgOid = '1.2.840.113549.1.1.5'; // sha1WithRSAEncryption

  it('should validate a complete SignerInfo (including optional attributes)', () => {
    const signerInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1), // version
        // IssuerAndSerialNumber
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // issuer (empty Name for test)
            emptySequenceNode(),
            intNode(42) // serialNumber
          ]
        ),
        // digestAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(digestAlgOid),
            // No parameters (optional)
          ]
        ),
        // authenticatedAttributes (optional) – we provide an empty SET
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [emptySetNode()]
        ),
        // digestEncryptionAlgorithm (signature algorithm)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(sigAlgOid)
            // No parameters
          ]
        ),
        // encryptedDigest (signature)
        octetStringNode('abcd1234'),
        // unauthenticatedAttributes (optional) – omitted in this test
      ]
    );

    const capture = {};
    const valid = asn1.validate(signerInfo, pkcs7asn1.signerValidator, capture);
    assert.strictEqual(valid, true);
    // captured fields
    assert.deepStrictEqual(capture.issuer, emptySequenceNode());
    assert.strictEqual(capture.serial, 42);
    assert.strictEqual(capture.digestAlgorithm, digestAlgOid);
    assert.strictEqual(capture.signatureAlgorithm, sigAlgOid);
    assert.strictEqual(capture.signature, hexToBytes('abcd1234'));
    assert.strictEqual(capture.authenticatedAttributes, hexToBytes('')); // empty SET captured as empty string
    assert.strictEqual(capture.unauthenticatedAttributes, undefined);
  });

  it('should reject when required fields are missing (e.g., missing encryptedDigest)', () => {
    const incompleteSignerInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        // IssuerAndSerialNumber present
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            emptySequenceNode(),
            intNode(1)
          ]
        ),
        // digestAlgorithm present
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(digestAlgOid)]
        ),
        // signatureAlgorithm present
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(sigAlgOid)]
        )
        // encryptedDigest omitted – validator expects OCTETSTRING at this position
      ]
    );

    assert.throws(() => {
      asn1.validate(incompleteSignerInfo, pkcs7asn1.signerValidator);
    }, /invalid tag/);
  });
});

/* -------------------------------------------------------------------------- */
/*                    SIGNEDDATA VALIDATOR TESTS                               */
/* -------------------------------------------------------------------------- */
describe('signedDataValidator', () => {
  const digestAlgOid = '1.3.14.3.2.26';
  const contentTypeOid = '1.2.840.113549.1.7.1';

  it('should validate a full SignedData structure with certificates and a signer', () => {
    // DigestAlgorithms SET with one algorithm identifier (SHA‑1, no parameters)
    const digestAlgorithms = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(digestAlgOid)]
        )
      ]
    );

    // ContentInfo (data, no encapsulated content)
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode(contentTypeOid)
        // optional content omitted
      ]
    );

    // Certificates (Context‑specific[0]) – we embed a single dummy certificate (just a SEQUENCE)
    const dummyCert = emptySequenceNode();
    const certificates = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      0,
      true,
      [dummyCert]
    );

    // SignerInfos SET with one signer (reuse signerValidator test case)
    const signerInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [emptySequenceNode(), intNode(99)]
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(digestAlgOid)]
        ),
        // authenticatedAttributes omitted
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode('1.2.840.113549.1.1.5')]
        ),
        octetStringNode('deadbeef')
        // unauthenticatedAttributes omitted
      ]
    );

    const signerInfos = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [signerInfo]
    );

    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1), // version
        digestAlgorithms,
        contentInfo,
        certificates,
        // crls omitted
        signerInfos
      ]
    );

    const capture = {};
    const valid = asn1.validate(signedData, pkcs7asn1.signedDataValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.version, 1);
    assert.deepStrictEqual(capture.digestAlgorithms, digestAlgorithms);
    assert.deepStrictEqual(capture.certificates, certificates);
    // signerInfos captured as raw SET value (binary string)
    assert.ok(Buffer.from(capture.signerInfos, 'binary').length > 0);
  });

  it('should validate SignedData when optional fields (certificates, crls, signerInfos) are omitted', () => {
    const digestAlgorithms = emptySetNode();
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [oidNode(contentTypeOid)]
    );

    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        digestAlgorithms,
        contentInfo
        // certificates, crls, signerInfos omitted (all optional)
      ]
    );

    const capture = {};
    const valid = asn1.validate(signedData, pkcs7asn1.signedDataValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.version, 1);
    assert.deepStrictEqual(capture.digestAlgorithms, digestAlgorithms);
    // optional captures should be undefined
    assert.strictEqual(capture.certificates, undefined);
    assert.strictEqual(capture.crls, undefined);
    assert.strictEqual(capture.signerInfos, undefined);
  });

  it('should reject when DigestAlgorithms is not a SET', () => {
    const wrongDigestAlgorithms = intNode(0); // wrong type
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [oidNode(contentTypeOid)]
    );

    const signedData = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(1),
        wrongDigestAlgorithms,
        contentInfo
      ]
    );

    assert.throws(() => {
      asn1.validate(signedData, pkcs7asn1.signedDataValidator);
    }, /invalid tag/);
  });
});

/* -------------------------------------------------------------------------- */
/*                  RECIPIENTINFO VALIDATOR TESTS                              */
/* -------------------------------------------------------------------------- */
describe('recipientInfoValidator', () => {
  const keyEncAlgOid = '1.2.840.113549.1.1.1'; // rsaEncryption

  it('should validate a complete RecipientInfo structure', () => {
    const recipientInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(0), // version
        // IssuerAndSerial
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            emptySequenceNode(), // dummy issuer
            intNode(12345) // serialNumber
          ]
        ),
        // keyEncryptionAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(keyEncAlgOid),
            // parameters (NULL) – encoded as an ASN.1 NULL node
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
          ]
        ),
        // encryptedKey
        octetStringNode('feedface')
      ]
    );

    const capture = {};
    const valid = asn1.validate(recipientInfo, pkcs7asn1.recipientInfoValidator, capture);
    assert.strictEqual(valid, true);
    assert.strictEqual(capture.version, 0);
    assert.deepStrictEqual(capture.issuer, emptySequenceNode());
    assert.strictEqual(capture.serial, 12345);
    assert.strictEqual(capture.encAlgorithm, keyEncAlgOid);
    assert.strictEqual(capture.encKey, hexToBytes('feedface'));
  });

  it('should reject when encryptedKey is missing', () => {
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
          [emptySequenceNode(), intNode(1)]
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(keyEncAlgOid)]
        )
        // encryptedKey omitted
      ]
    );

    assert.throws(() => {
      asn1.validate(recipientInfo, pkcs7asn1.recipientInfoValidator);
    }, /invalid tag/);
  });
});
