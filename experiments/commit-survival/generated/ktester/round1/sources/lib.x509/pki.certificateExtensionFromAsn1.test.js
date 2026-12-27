const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const oids = node_forge.pki.oids;

/**
 * Helper to build a single extension ASN.1 object.
 *
 * @param {string} oid - dotted string OID of the extension.
 * @param {Object} valueAsn1 - ASN.1 object that will be DER‑encoded and placed
 *   inside the OCTET STRING of the extension.
 * @param {boolean} [critical] - whether the extension is marked critical.
 * @returns {Object} ASN.1 SEQUENCE representing the extension.
 */
function buildExtension(oid, valueAsn1, critical) {
  const oidDer = asn1.oidToDer(oid).getBytes();
  const valueDer = asn1.toDer(valueAsn1).getBytes();

  const seqValues = [
    // extnID
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oidDer)
  ];

  if (critical) {
    // critical BOOLEAN TRUE (0xFF)
    seqValues.push(
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false,
        String.fromCharCode(0xFF))
    );
  }

  // extnValue (OCTET STRING)
  seqValues.push(
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, valueDer)
  );

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seqValues);
}

/**
 * Builds a BIT STRING ASN.1 object for the keyUsage extension.
 *
 * @param {number[]} bits - array of bit positions (0‑based) that should be set.
 * @returns {Object} ASN.1 BITSTRING.
 */
function buildKeyUsageBitString(bits) {
  // compute the two bytes that hold the bits (up to 9 bits are used)
  let b2 = 0x00;
  let b3 = 0x00;
  bits.forEach(bit => {
    if (bit < 8) {
      b2 |= (0x80 >> bit);
    } else {
      b3 |= (0x80 >> (bit - 8));
    }
  });
  // first byte = number of unused bits (0)
  const value = String.fromCharCode(0) + String.fromCharCode(b2) + (b3 ? String.fromCharCode(b3) : '');
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, value);
}

/**
 * Builds a SEQUENCE ASN.1 object for the basicConstraints extension.
 *
 * @param {boolean} cA - whether the cA flag is true.
 * @param {number} [pathLen] - optional path length constraint.
 * @returns {Object} ASN.1 SEQUENCE.
 */
function buildBasicConstraintsSeq(cA, pathLen) {
  const values = [];

  if (cA) {
    // BOOLEAN TRUE = 0xFF
    values.push(
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false,
        String.fromCharCode(0xFF))
    );
  }

  if (typeof pathLen !== 'undefined') {
    const intDer = asn1.integerToDer(pathLen).getBytes();
    values.push(
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, intDer)
    );
  }

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, values);
}

/**
 * Builds a generic OCTET STRING value for an unknown extension.
 *
 * @param {string} raw - arbitrary string payload.
 * @returns {Object} ASN.1 OCTETSTRING.
 */
function buildRawOctetString(raw) {
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, raw);
}

/* -------------------------------------------------------------------------- */
/* Helper functions that rely on the forge namespace (util functions, etc.)   */
/* -------------------------------------------------------------------------- */
const forge = node_forge; // reuse the same instance; do NOT redeclare asn1/oids

function buildExtKeyUsageSeq(oidList) {
  const vals = oidList.map(oid => {
    const der = asn1.oidToDer(oid).getBytes();
    return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, der);
  });
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, vals);
}
function buildSubjectAltNameSeq(names) {
  const seqVals = names.map(n => {
    let value = n.value;
    if (n.type === 7 && n.ip) {
      // IP address – convert to raw bytes
      value = forge.util.bytesFromIP(n.ip);
    } else if (n.type === 8 && n.oid) {
      // registeredID – OID inside the OCTET STRING
      value = asn1.oidToDer(n.oid).getBytes();
    }
    return asn1.create(asn1.Class.CONTEXT_SPECIFIC, n.type, false, value);
  });
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seqVals);
}
function buildNsCertTypeBitString(flags) {
  const flagMap = {
    client: 0,
    server: 1,
    email: 2,
    objsign: 3,
    reserved: 4,
    sslCA: 5,
    emailCA: 6,
    objCA: 7
  };
  let b = 0x00;
  flags.forEach(f => {
    const pos = flagMap[f];
    if (typeof pos !== 'undefined') {
      b |= (0x80 >> pos);
    }
  });
  const value = String.fromCharCode(0) + String.fromCharCode(b);
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, value);
}
function buildSubjectKeyIdentifierOctet(hex) {
  const bytes = forge.util.hexToBytes(hex);
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, bytes);
}
function buildMissingExtnValue(oid) {
  const oidDer = asn1.oidToDer(oid).getBytes();
  // OID + BOOLEAN only
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oidDer),
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false,
      String.fromCharCode(0xFF))
    // No OCTET STRING follows → malformed
  ]);
}
function buildMissingOid(valueAsn1, critical) {
  const seqVals = [];
  if (critical) {
    seqVals.push(
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false,
        String.fromCharCode(0xFF))
    );
  }
  const valueDer = asn1.toDer(valueAsn1).getBytes();
  seqVals.push(
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, valueDer)
  );
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seqVals);
}
function buildWrongExtnValueType(oid) {
  const oidDer = asn1.oidToDer(oid).getBytes();
  // OID + BOOLEAN + INTEGER (instead of OCTET STRING)
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oidDer),
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false,
      String.fromCharCode(0xFF)),
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      asn1.integerToDer(1).getBytes())
  ]);
}
function buildMalformedValue(oid, inner) {
  const oidDer = asn1.oidToDer(oid).getBytes();
  const innerDer = asn1.toDer(inner).getBytes();
  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oidDer),
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, innerDer)
  ]);
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                                  */
/* -------------------------------------------------------------------------- */
describe('pki.certificateExtensionFromAsn1', function () {
  before(function () {
    // No global setup needed.
  });

  beforeEach(function () {
    // Nothing to reset before each test.
  });

  afterEach(function () {
    // Nothing to clean up after each test.
  });

  after(function () {
    // No global teardown required.
  });

  it('should correctly parse a non‑critical keyUsage extension', function () {
    // digitalSignature (bit 0) and keyEncipherment (bit 2) set.
    const keyUsageBits = [0, 2];
    const bitString = buildKeyUsageBitString(keyUsageBits);
    const ext = buildExtension('2.5.29.15', bitString); // OID for keyUsage

    const parsed = node_forge.pki.certificateExtensionFromAsn1(ext);

    assert.strictEqual(parsed.id, oids['keyUsage']);
    assert.strictEqual(parsed.name, 'keyUsage');
    assert.strictEqual(parsed.critical, false);
    assert.strictEqual(parsed.digitalSignature, true);
    assert.strictEqual(parsed.keyEncipherment, true);
    // all other flags should be false / undefined
    assert.strictEqual(parsed.nonRepudiation || false, false);
    assert.strictEqual(parsed.keyCertSign || false, false);
  });

  it('should correctly parse a critical keyUsage extension', function () {
    const keyUsageBits = [1, 5]; // nonRepudiation (1) and keyCertSign (5)
    const bitString = buildKeyUsageBitString(keyUsageBits);
    const ext = buildExtension('2.5.29.15', bitString, true); // critical flag

    const parsed = node_forge.pki.certificateExtensionFromAsn1(ext);

    assert.strictEqual(parsed.id, oids['keyUsage']);
    assert.strictEqual(parsed.name, 'keyUsage');
    assert.strictEqual(parsed.critical, true);
    assert.strictEqual(parsed.nonRepudiation, true);
    assert.strictEqual(parsed.keyCertSign, true);
    // ensure unrelated flags are false / undefined
    assert.strictEqual(parsed.digitalSignature || false, false);
  });

  it('should correctly parse a basicConstraints extension with cA and pathLen', function () {
    const bcSeq = buildBasicConstraintsSeq(true, 3);
    const ext = buildExtension('2.5.29.19', bcSeq); // OID for basicConstraints

    const parsed = node_forge.pki.certificateExtensionFromAsn1(ext);

    assert.strictEqual(parsed.id, oids['basicConstraints']);
    assert.strictEqual(parsed.name, 'basicConstraints');
    assert.strictEqual(parsed.cA, true);
    assert.strictEqual(parsed.pathLenConstraint, 3);
  });

  it('should handle an unknown extension without throwing', function () {
    const rawOctet = buildRawOctetString('foobar');
    const unknownOid = '1.2.3.4.5';
    const ext = buildExtension(unknownOid, rawOctet);

    const parsed = node_forge.pki.certificateExtensionFromAsn1(ext);

    assert.strictEqual(parsed.id, unknownOid);
    // name is not defined for unknown OIDs
    assert.strictEqual(parsed.name, undefined);
    // value should be the raw bytes we supplied (including OCTET STRING tag/len)
    assert.strictEqual(parsed.value, '\x04\x06foobar');
  });

  it('should correctly parse a wide range of extensions (including errors)', function () {
    // ------------------------------------------------------------------
    // Define the test matrix.
    // ------------------------------------------------------------------
    const cases = [
      // 1. non‑critical keyUsage (digitalSignature + keyEncipherment)
      {
        description: 'non‑critical keyUsage (bits 0 & 2 set)',
        ext: buildExtension(
          oids['keyUsage'],
          buildKeyUsageBitString([0, 2])
        ),
        expected: {
          id: oids['keyUsage'],
          name: 'keyUsage',
          critical: false,
          digitalSignature: true,
          keyEncipherment: true,
          nonRepudiation: false,
          dataEncipherment: false,
          keyAgreement: false,
          keyCertSign: false,
          cRLSign: false,
          encipherOnly: false,
          decipherOnly: false
        }
      },

      // 2. critical keyUsage (bits 1 & 5 set)
      {
        description: 'critical keyUsage (bits 1 & 5 set)',
        ext: buildExtension(
          oids['keyUsage'],
          buildKeyUsageBitString([1, 5]),
          true
        ),
        expected: {
          id: oids['keyUsage'],
          name: 'keyUsage',
          critical: true,
          nonRepudiation: true,
          keyCertSign: true,
          digitalSignature: false,
          keyEncipherment: false
        }
      },

      // 3. basicConstraints with cA and pathLen = 3
      {
        description: 'basicConstraints with cA=true and pathLen=3',
        ext: buildExtension(
          oids['basicConstraints'],
          buildBasicConstraintsSeq(true, 3)
        ),
        expected: {
          id: oids['basicConstraints'],
          name: 'basicConstraints',
          critical: false,
          cA: true,
          pathLenConstraint: 3
        }
      },

      // 4. basicConstraints with cA=false, no pathLen
      {
        description: 'basicConstraints with cA=false, no pathLen',
        ext: buildExtension(
          oids['basicConstraints'],
          buildBasicConstraintsSeq(false)
        ),
        expected: {
          id: oids['basicConstraints'],
          name: 'basicConstraints',
          critical: false,
          cA: false
        }
      },

      // 5. extKeyUsage with known and unknown OIDs
      {
        description: 'extKeyUsage (serverAuth + unknown OID)',
        ext: buildExtension(
          oids['extKeyUsage'],
          buildExtKeyUsageSeq([
            oids['serverAuth'],
            '1.2.3.4.5' // unknown
          ])
        ),
        expected: {
          id: oids['extKeyUsage'],
          name: 'extKeyUsage',
          critical: false,
          serverAuth: true,
          '1.2.3.4.5': true
        }
      },

      // 6. nsCertType with client & server bits set
      {
        description: 'nsCertType (client & server bits set)',
        ext: buildExtension(
          oids['nsCertType'],
          buildNsCertTypeBitString(['client', 'server'])
        ),
        expected: {
          id: oids['nsCertType'],
          name: 'nsCertType',
          critical: false,
          client: true,
          server: true,
          email: false,
          objsign: false,
          reserved: false,
          sslCA: false,
          emailCA: false,
          objCA: false
        }
      },

      // 7. nsCertType with all bits set
      {
        description: 'nsCertType (all bits set)',
        ext: buildExtension(
          oids['nsCertType'],
          buildNsCertTypeBitString([
            'client', 'server', 'email', 'objsign',
            'reserved', 'sslCA', 'emailCA', 'objCA'
          ])
        ),
        expected: {
          id: oids['nsCertType'],
          name: 'nsCertType',
          critical: false,
          client: true,
          server: true,
          email: true,
          objsign: true,
          reserved: true,
          sslCA: true,
          emailCA: true,
          objCA: true
        }
      },

      // 8. subjectAltName with DNS, IP, registeredID
      {
        description: 'subjectAltName (DNS, IP, registeredID)',
        ext: buildExtension(
          oids['subjectAltName'],
          buildSubjectAltNameSeq([
            {type: 2, value: 'example.com'}, // dNSName
            {type: 7, ip: '127.0.0.1'},   // IPAddress
            {type: 8, value: '1.2.3.4', oid: '1.2.3.4'} // registeredID
          ])
        ),
        expected: {
          id: oids['subjectAltName'],
          name: 'subjectAltName',
          critical: false,
          altNames: [
            {type: 2, value: 'example.com'},
            {type: 7, value: '\x7F\x00\x00\x01', ip: '127.0.0.1'},
            {type: 8, value: '*\x03\x04', oid: '1.2.3.4'}
          ]
        }
      },

      // 9. subjectAltName with rfc822Name and uniformResourceIdentifier
      {
        description: 'subjectAltName (rfc822Name & URI)',
        ext: buildExtension(
          oids['subjectAltName'],
          buildSubjectAltNameSeq([
            {type: 1, value: 'user@example.com'},
            {type: 6, value: 'https://example.com'}
          ])
        ),
        expected: {
          id: oids['subjectAltName'],
          name: 'subjectAltName',
          critical: false,
          altNames: [
            {type: 1, value: 'user@example.com'},
            {type: 6, value: 'https://example.com'}
          ]
        }
      },

      // 10. subjectKeyIdentifier
      {
        description: 'subjectKeyIdentifier (raw bytes DE AD BE EF)',
        ext: buildExtension(
          oids['subjectKeyIdentifier'],
          buildSubjectKeyIdentifierOctet('DEADBEEF')
        ),
        expected: {
          id: oids['subjectKeyIdentifier'],
          name: 'subjectKeyIdentifier',
          critical: false,
          subjectKeyIdentifier: 'deadbeef'
        }
      },

      // 11. unknown extension (critical)
      {
        description: 'unknown critical extension',
        ext: buildExtension(
          '1.2.3.999',
          buildRawOctetString('custom'),
          true
        ),
        expected: {
          id: '1.2.3.999',
          critical: true,
          value: '\x04\x06custom' // raw OCTET STRING bytes
        }
      },

      // 12. unknown extension (non‑critical)
      {
        description: 'unknown non‑critical extension',
        ext: buildExtension(
          '1.2.3.999',
          buildRawOctetString('custom')
        ),
        expected: {
          id: '1.2.3.999',
          critical: false,
          value: '\x04\x06custom'
        }
      },

      // ------------------------------------------------------------------
      // Error cases – each should cause the function to throw.
      // ------------------------------------------------------------------
      {
        description: 'missing extnValue (critical flag present)',
        ext: buildMissingExtnValue(oids['keyUsage']),
        expectError: true
      },
      {
        description: 'missing OID',
        ext: buildMissingOid(buildKeyUsageBitString([0]), false),
        expectError: true
      },
      {
        description: 'critical flag present but extnValue not OCTET STRING',
        ext: buildWrongExtnValueType(oids['keyUsage']),
        expectError: true
      },
      {
        description: 'basicConstraints value is INTEGER (malformed)',
        ext: buildMalformedValue(
          oids['basicConstraints'],
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(1).getBytes())
        ),
        expectError: true
      },
      {
        description: 'extKeyUsage value is INTEGER (malformed)',
        ext: buildMalformedValue(
          oids['extKeyUsage'],
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(1).getBytes())
        ),
        expectError: true
      },
      {
        description: 'nsCertType value is INTEGER (malformed)',
        ext: buildMalformedValue(
          oids['nsCertType'],
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(1).getBytes())
        ),
        expectError: true
      },
      {
        description: 'subjectAltName value is INTEGER (malformed)',
        ext: buildMalformedValue(
          oids['subjectAltName'],
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(1).getBytes())
        ),
        expectError: true
      },
      {
        description: 'subjectKeyIdentifier value is INTEGER (malformed)',
        ext: buildMalformedValue(
          oids['subjectKeyIdentifier'],
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(1).getBytes())
        ),
        expectError: true
      },
      {
        description: 'extension contains only OID (no critical flag or value)',
        ext: (function () {
          const oidDer = asn1.oidToDer(oids['keyUsage']).getBytes();
          return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oidDer)
          ]);
        })(),
        expectError: true
      }
    ];

    // ------------------------------------------------------------------
    // Execute each case.
    // ------------------------------------------------------------------
    cases.forEach(testCase => {
      if (testCase.expectError) {
        // Expect the function to throw.
        assert.throws(() => {
          forge.pki.certificateExtensionFromAsn1(testCase.ext);
        }, Error, `Expected error for case: ${testCase.description}`);
      } else {
        // Normal parsing – compare the returned object with expectations.
        const result = forge.pki.certificateExtensionFromAsn1(testCase.ext);

        // Verify mandatory fields.
        assert.strictEqual(result.id, testCase.expected.id,
          `${testCase.description} – id`);
        if ('name' in testCase.expected) {
          assert.strictEqual(result.name, testCase.expected.name,
            `${testCase.description} – name`);
        }
        if ('critical' in testCase.expected) {
          assert.strictEqual(result.critical, testCase.expected.critical,
            `${testCase.description} – critical`);
        }

        // Verify any additional properties (flags, altNames, etc.).
        Object.keys(testCase.expected).forEach(key => {
          if (['id', 'name', 'critical'].includes(key)) return; // already checked
          const expectedVal = testCase.expected[key];
          const actualVal = result[key];

          if (Array.isArray(expectedVal)) {
            // Deep compare arrays (used for altNames)
            assert.strictEqual(Array.isArray(actualVal), true,
              `${testCase.description} – ${key} should be an array`);
            assert.strictEqual(actualVal.length, expectedVal.length,
              `${testCase.description} – ${key} length`);
            expectedVal.forEach((expItem, idx) => {
              const actItem = actualVal[idx];
              Object.keys(expItem).forEach(prop => {
                assert.strictEqual(actItem[prop], expItem[prop],
                  `${testCase.description} – ${key}[${idx}].${prop}`);
              });
            });
          } else if (typeof expectedVal === 'object' && expectedVal !== null) {
            // Shallow compare objects (e.g., subjectKeyIdentifier)
            Object.keys(expectedVal).forEach(prop => {
              assert.strictEqual(actualVal[prop], expectedVal[prop],
                `${testCase.description} – ${key}.${prop}`);
            });
          } else {
            // Primitive comparison
            assert.strictEqual(actualVal, expectedVal,
              `${testCase.description} – ${key}`);
          }
        });
      }
    });
  });
});
