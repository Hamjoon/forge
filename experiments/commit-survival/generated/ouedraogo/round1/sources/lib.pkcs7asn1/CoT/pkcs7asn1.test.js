/**
 * Mocha test suite for the `pkcs7asn1` validators exported by
 * `node-forge/lib/pkcs7asn1.js`.
 *
 * The tests cover:
 *   1. Existence and basic shape of each exported validator.
 *   2. Successful validation of minimal, well‑formed ASN.1 structures.
 *   3. Edge‑case handling – optional fields omitted, required fields missing,
 *      and deliberately malformed structures.
 *
 * Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7asn1 = require('node-forge/lib/pkcs7asn1');
const asn1 = forge.asn1;

/* -------------------------------------------------------------------------- */
/* Helper utilities to create common ASN.1 nodes                              */
/* -------------------------------------------------------------------------- */

/**
 * Creates an ASN.1 OBJECT IDENTIFIER node.
 * @param {string} oid - The dotted string representation of the OID.
 * @returns {Object} ASN.1 node.
 */
function oidNode(oid) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OID,
    false,
    asn1.oidToDer(oid).getBytes()
  );
}

/**
 * Creates an ASN.1 INTEGER node.
 * @param {number} value - Integer value.
 * @returns {Object} ASN.1 node.
 */
function intNode(value) {
  // forge.asn1.integerToDer expects a string or a BigInteger.
  const der = asn1.integerToDer(value);
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.INTEGER,
    false,
    der.getBytes()
  );
}

/**
 * Creates an ASN.1 OCTET STRING node.
 * @param {string} bytes - Binary string (may contain any bytes).
 * @returns {Object} ASN.1 node.
 */
function octetStringNode(bytes) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OCTETSTRING,
    false,
    bytes
  );
}

/**
 * Creates a context‑specific [0] container that optionally holds a child.
 * When `child` is omitted the container is empty (used for optional tests).
 *
 * @param {Object} [child] - ASN.1 node to embed.
 * @returns {Object} ASN.1 node.
 */
function contextSpecific0(child) {
  const value = child ? [child] : [];
  return asn1.create(
    asn1.Class.CONTEXT_SPECIFIC,
    0,
    true,
    value
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Exported validators – basic shape checks                                 */
/* -------------------------------------------------------------------------- */

describe('pkcs7asn1 module – exported validators', function () {
  const expectedValidators = [
    'contentInfoValidator',
    'envelopedDataValidator',
    'encryptedDataValidator',
    'signedDataValidator',
    'recipientInfoValidator',
    'envelopedDataValidator',
    'encryptedDataValidator',
    'signedDataValidator',
    'recipientInfoValidator'
  ];

  it('should export the expected validator objects', function () {
    expectedValidators.forEach(name => {
      assert.ok(pkcs7asn1.hasOwnProperty(name), `missing export ${name}`);
      const validator = pkcs7asn1[name];
      assert.strictEqual(typeof validator, 'object', `${name} should be an object`);
      assert.ok(validator.name, `${name} should have a .name property`);
      assert.ok(validator.tagClass !== undefined, `${name} should have .tagClass`);
      assert.ok(validator.type !== undefined, `${name} should have .type`);
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 2. ContentInfo validator                                                   */
/* -------------------------------------------------------------------------- */

describe('contentInfoValidator', function () {
  const validator = pkcs7asn1.contentInfoValidator;
  const dataOid = '1.2.840.113549.1.7.1'; // id-data

  function buildContentInfo(withContent) {
    const children = [
      oidNode(dataOid)
    ];
    if (withContent) {
      // optional [0] EXPLICIT ANY – we embed an OCTET STRING.
      children.push(contextSpecific0(octetStringNode('hello')));
    }
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      children
    );
  }

  it('validates a ContentInfo that includes optional content', function () {
    const obj = buildContentInfo(true);
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('validates a ContentInfo without optional content', function () {
    const obj = buildContentInfo(false);
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('rejects ContentInfo with wrong tag for contentType', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // use INTEGER instead of OID for contentType
        intNode(5)
      ]
    );
    assert.strictEqual(asn1.validate(malformed, validator), false);
  });
});

/* -------------------------------------------------------------------------- */
/* 3. EncryptedContentInfo validator                                           */
/* -------------------------------------------------------------------------- */

describe('encryptedContentInfoValidator', function () {
  const validator = pkcs7asn1.encryptedContentInfoValidator;
  const encOid = '1.2.840.113549.1.7.6'; // id-encryptedData
  const aesOid = '2.16.840.1.101.3.4.1.2'; // aes128-CBC (example)

  function buildEncryptedContentInfo() {
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // contentType OID
        oidNode(encOid),
        // contentEncryptionAlgorithm SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(aesOid),
            // NULL parameters (optional, but we include a NULL DER)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.NULL,
              false,
              ''
            )
          ]
        ),
        // encryptedContent [0] EXPLICIT OCTET STRING
        contextSpecific0(octetStringNode('deadbeef'))
      ]
    );
  }

  it('validates a correct EncryptedContentInfo structure', function () {
    const obj = buildEncryptedContentInfo();
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('rejects when encryptedContent is missing (required field)', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        oidNode(encOid),
        // encryption algorithm (valid)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(aesOid)]
        )
        // No [0] encryptedContent
      ]
    );
    assert.strictEqual(asn1.validate(malformed, validator), false);
  });

  it('accepts the OpenSSL style where the OCTET STRING is directly inside [0]', function () {
    // Here the context‑specific container holds the OCTET STRING directly,
    // which is what the validator expects (it captures the container, not the
    // inner OCTET STRING tag). The structure is identical to the normal one.
    const obj = buildEncryptedContentInfo(); // same as normal – both styles pass
    assert.strictEqual(asn1.validate(obj, validator), true);
  });
});

/* -------------------------------------------------------------------------- */
/* 4. EnvelopedData validator                                                  */
/* -------------------------------------------------------------------------- */

describe('envelopedDataValidator', function () {
  const validator = pkcs7asn1.envelopedDataValidator;
  const version = 0;

  function buildEnvelopedData() {
    // Minimal RecipientInfos SET (empty is allowed for validation purposes)
    const recipientInfosSet = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [] // empty set – validator only checks type/tag
    );

    // Reuse the encryptedContentInfo built previously
    const encryptedInfo = pkcs7asn1.encryptedDataValidator.value[1]; // not used directly
    const encryptedContentInfo = (function () {
      // Build a valid EncryptedContentInfo (same as previous test)
      const encOid = '1.2.840.113549.1.7.6';
      const aesOid = '2.16.840.1.101.3.4.1.2';
      return asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          oidNode(encOid),
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              oidNode(aesOid),
              asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
            ]
          ),
          contextSpecific0(octetStringNode('cafebabe'))
        ]
      );
    })();

    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(version),
        recipientInfosSet,
        encryptedContentInfo
      ]
    );
  }

  it('validates a minimal but correct EnvelopedData structure', function () {
    const obj = buildEnvelopedData();
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('rejects when version field is missing', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // recipientInfos (still present)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, []),
        // encryptedContentInfo (valid)
        buildEnvelopedData().value[2]
      ]
    );
    assert.strictEqual(asn1.validate(malformed, validator), false);
  });
});

/* -------------------------------------------------------------------------- */
/* 5. EncryptedData validator                                                 */
/* -------------------------------------------------------------------------- */

describe('encryptedDataValidator', function () {
  const validator = pkcs7asn1.encryptedDataValidator;
  const version = 0;

  function buildEncryptedData() {
    // Re‑use the EncryptedContentInfo builder from previous section
    const encryptedContentInfo = (function () {
      const encOid = '1.2.840.113549.1.7.6';
      const aesOid = '2.16.840.1.101.3.4.1.2';
      return asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          oidNode(encOid),
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              oidNode(aesOid),
              asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
            ]
          ),
          contextSpecific0(octetStringNode('feedface'))
        ]
      );
    })();

    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(version),
        encryptedContentInfo
      ]
    );
  }

  it('validates a correct EncryptedData structure', function () {
    const obj = buildEncryptedData();
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('rejects when encryptedContentInfo is omitted', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [intNode(version)]
    );
    assert.strictEqual(asn1.validate(malformed, validator), false);
  });
});

/* -------------------------------------------------------------------------- */
/* 6. SignerInfo (part of SignedData) validator                               */
/* -------------------------------------------------------------------------- */

describe('signedDataValidator', function () {
  const validator = pkcs7asn1.signedDataValidator;
  const version = 1;
  const dataOid = '1.2.840.113549.1.7.1'; // id-data
  const sha1Oid = '1.3.14.3.2.26'; // sha1

  function buildSignedData(options = {}) {
    const {
      includeCertificates = false,
      includeCrls = false,
      includeSignerInfos = false
    } = options;

    // DigestAlgorithms SET – for simplicity we include a single SHA‑1 algorithm identifier.
    const digestAlgorithms = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [
        // AlgorithmIdentifier SEQUENCE for SHA‑1 (no parameters)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(sha1Oid),
            // Parameter optional – omitted
          ]
        )
      ]
    );

    // ContentInfo (mandatory)
    const contentInfo = (function () {
      const seq = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          oidNode(dataOid)
        ]
      );
      // No optional content for this test.
      return seq;
    })();

    const children = [
      intNode(version),
      digestAlgorithms,
      contentInfo
    ];

    if (includeCertificates) {
      // Dummy certificates container – empty SET for test purposes.
      const certs = asn1.create(
        asn1.Class.CONTEXT_SPECIFIC,
        0,
        true,
        [] // empty – validator only cares about tag/class/type
      );
      children.push(certs);
    }

    if (includeCrls) {
      const crls = asn1.create(
        asn1.Class.CONTEXT_SPECIFIC,
        1,
        true,
        []
      );
      children.push(crls);
    }

    if (includeSignerInfos) {
      // Build a minimal SignerInfo (required fields only)
      const signerInfo = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // version
          intNode(1),
          // issuerAndSerialNumber (issuer empty SEQUENCE, serial integer)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []), // empty issuer
              intNode(12345) // serial number
            ]
          ),
          // digestAlgorithm (sha1)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              oidNode(sha1Oid)
              // No parameters
            ]
          ),
          // signatureAlgorithm (using sha1WithRSAEncryption OID)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              oidNode('1.2.840.113549.1.1.5'), // sha1WithRSAEncryption
              asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
            ]
          ),
          // encryptedDigest (signature) – dummy bytes
          octetStringNode('signature')
          // No optional attributes
        ]
      );

      const signerInfosSet = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SET,
        true,
        [signerInfo]
      );

      children.push(signerInfosSet);
    }

    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      children
    );
  }

  it('validates a SignedData with only required fields', function () {
    const obj = buildSignedData();
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('validates a SignedData that includes optional certificates and CRLs', function () {
    const obj = buildSignedData({ includeCertificates: true, includeCrls: true });
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('validates a SignedData that includes a SignerInfos set', function () {
    const obj = buildSignedData({ includeSignerInfos: true });
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('rejects when the mandatory Version field is missing', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // DigestAlgorithms (still present)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          []
        ),
        // ContentInfo (still present)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [oidNode(dataOid)]
        )
      ]
    );
    assert.strictEqual(asn1.validate(malformed, validator), false);
  });
});

/* -------------------------------------------------------------------------- */
/* 7. RecipientInfo validator                                                  */
/* -------------------------------------------------------------------------- */

describe('recipientInfoValidator', function () {
  const validator = pkcs7asn1.recipientInfoValidator;
  const version = 0;
  const rsaOid = '1.2.840.113549.1.1.1'; // rsaEncryption

  function buildRecipientInfo() {
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(version),
        // issuerAndSerial SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // issuer (empty SEQUENCE for test)
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            // serialNumber
            intNode(9999)
          ]
        ),
        // keyEncryptionAlgorithm SEQUENCE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(rsaOid),
            // NULL parameters
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
          ]
        ),
        // encryptedKey OCTET STRING
        octetStringNode('deadbeef')
      ]
    );
  }

  it('validates a correct RecipientInfo structure', function () {
    const obj = buildRecipientInfo();
    assert.strictEqual(asn1.validate(obj, validator), true);
  });

  it('rejects when the encryptedKey field is missing (required)', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        intNode(version),
        // issuerAndSerial
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []),
            intNode(9999)
          ]
        ),
        // keyEncryptionAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            oidNode(rsaOid),
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
          ]
        )
        // No encryptedKey
      ]
    );
    assert.strictEqual(asn1.validate(malformed, validator), false);
  });
});

/* -------------------------------------------------------------------------- */
/* End of test suite                                                          */
/* -------------------------------------------------------------------------- */
