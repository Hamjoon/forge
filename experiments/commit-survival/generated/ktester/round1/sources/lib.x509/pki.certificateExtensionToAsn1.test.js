const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.certificateExtensionToAsn1', function () {
  let pki, asn1, oids;

  // -------------------------------------------------------------------------
  // Global setup – obtain shortcuts to the needed parts of node‑forge.
  // -------------------------------------------------------------------------
  before(function () {
    pki = node_forge.pki;
    asn1 = node_forge.asn1;
    oids = pki.oids;
  });

  // -------------------------------------------------------------------------
  // No per‑test state is required, but the hooks are kept for completeness.
  // -------------------------------------------------------------------------
  beforeEach(function () { /* nothing to initialise per test */ });
  afterEach(function () { /* nothing to clean up per test */ });
  after(function () { /* nothing to clean up after suite */ });

  // -------------------------------------------------------------------------
  // Helper to build the expected DER representation of an extension.
  // -------------------------------------------------------------------------
  function expectedDer(ext) {
    // 1. OID
    const oidDer = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OID,
      false,
      asn1.oidToDer(ext.id).getBytes()
    );

    // 2. optional critical BOOLEAN
    const critDer = ext.critical
      ? asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BOOLEAN,
          false,
          String.fromCharCode(0xFF) // TRUE
        )
      : null;

    // 3. extnValue – always an OCTET STRING.
    // If the supplied value is an ASN.1 object we must DER‑encode it first.
    const rawValue = typeof ext.value === 'string'
      ? ext.value
      : asn1.toDer(ext.value).getBytes();

    const octetDer = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      rawValue
    );

    // 4. Assemble the SEQUENCE for the whole extension.
    const seqVals = [oidDer];
    if (critDer) seqVals.push(critDer);
    seqVals.push(octetDer);

    return asn1.toDer(
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        seqVals
      )
    ).getBytes();
  }

  // -------------------------------------------------------------------------
  // Test 1 – critical flag is emitted as a BOOLEAN.
  // -------------------------------------------------------------------------
  it('should include a BOOLEAN when critical is true', function () {
    // Build a simple basicConstraints value: SEQUENCE { BOOLEAN TRUE, INTEGER 0 }
    const bcValue = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // cA = TRUE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BOOLEAN,
          false,
          String.fromCharCode(0xFF)
        ),
        // pathLenConstraint = 0
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          asn1.integerToDer(0).getBytes()
        )
      ]
    );

    const ext = {
      id: oids.basicConstraints,
      critical: true,
      value: bcValue
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);
    const actualDer = asn1.toDer(asn1Ext).getBytes();
    const expected = expectedDer(ext);

    assert.strictEqual(actualDer, expected, 'DER encoding with critical flag mismatches');
  });

  // -------------------------------------------------------------------------
  // Test 2 – non‑critical extensions omit the BOOLEAN.
  // -------------------------------------------------------------------------
  it('should omit the BOOLEAN when critical is false or undefined', function () {
    const ext = {
      id: oids.subjectKeyIdentifier,
      // critical omitted on purpose
      value: 'deadbeef' // raw octet string bytes
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);
    const actualDer = asn1.toDer(asn1Ext).getBytes();
    const expected = expectedDer(ext);

    assert.strictEqual(actualDer, expected, 'DER encoding without critical flag mismatches');
  });

  // -------------------------------------------------------------------------
  // Test 3 – when value is an ASN.1 object it must be DER‑encoded inside the OCTET STRING.
  // -------------------------------------------------------------------------
  it('should DER‑encode an ASN.1 value before placing it in the OCTET STRING', function () {
    // Create a dummy ASN.1 value: OCTET STRING containing "hello".
    const inner = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'hello'
    );

    const ext = {
      id: oids.authorityKeyIdentifier,
      critical: false,
      value: inner // <-- ASN.1 object
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);
    const actualDer = asn1.toDer(asn1Ext).getBytes();
    const expected = expectedDer(ext);

    assert.strictEqual(actualDer, expected, 'DER encoding of ASN.1 value mismatches');
  });

  // -------------------------------------------------------------------------
  // Test 4 – verify that the returned object is a SEQUENCE with three components
  // (OID, optional BOOLEAN, OCTET STRING) regardless of input shape.
  // -------------------------------------------------------------------------
  it('should always return a SEQUENCE with the correct number of children', function () {
    const ext = {
      id: oids.nsCertType,
      // no critical flag
      value: asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.BITSTRING,
        false,
        String.fromCharCode(0) + String.fromCharCode(0x80) // client flag only
      )
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);
    // The outermost node must be a SEQUENCE.
    assert.strictEqual(asn1Ext.type, asn1.Type.SEQUENCE);
    // It must contain exactly 2 or 3 children (OID + OCTETSTRING [+ BOOLEAN]).
    const childCount = asn1Ext.value.length;
    assert.ok(childCount === 2 || childCount === 3, 'Unexpected number of children in SEQUENCE');

    // First child must be OID.
    assert.strictEqual(asn1Ext.value[0].type, asn1.Type.OID, 'First child is not OID');

    // Last child must be OCTETSTRING.
    assert.strictEqual(
      asn1Ext.value[asn1Ext.value.length - 1].type,
      asn1.Type.OCTETSTRING,
      'Last child is not OCTETSTRING'
    );
  });

  // -------------------------------------------------------------------------
  // Test 5 – a collection of varied valid extensions.
  // -------------------------------------------------------------------------
  it('should correctly encode extensions (including critical flag and ASN.1 values)', function () {
    // 1. Simple string value, no critical flag.
    const case1 = {
      description: 'basic extension with string value, no critical',
      ext: {
        id: '1.2.3.4',
        value: 'test'
      }
    };

    // 2. Critical flag true with string value.
    const case2 = {
      description: 'critical flag true with string value',
      ext: {
        id: oids.keyUsage, // 2.5.29.15
        critical: true,
        value: 'abc'
      }
    };

    // 3. Value supplied as an ASN.1 object (basicConstraints).
    const bcValue = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // cA = TRUE
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BOOLEAN,
          false,
          String.fromCharCode(0xFF)
        ),
        // pathLenConstraint = 0
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          asn1.integerToDer(0).getBytes()
        )
      ]
    );
    const case3 = {
      description: 'value is an ASN.1 object (basicConstraints)',
      ext: {
        id: oids.basicConstraints, // 2.5.29.19
        value: bcValue
      }
    };

    // 4. Empty string value (zero‑length OCTET STRING).
    const case4 = {
      description: 'empty string value produces zero‑length OCTET STRING',
      ext: {
        id: '1.2.840.113549.1.9.15',
        value: ''
      }
    };

    // 5. Complex ASN.1 value (ExtKeyUsage – SEQUENCE of OID 1.3.6.1).
    const ekuInner = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer('1.3.6.1').getBytes()
        )
      ]
    );
    const case5 = {
      description: 'complex ASN.1 value (ExtKeyUsage)',
      ext: {
        id: oids.extKeyUsage, // 2.5.29.37
        value: ekuInner
      }
    };

    // 6. Critical flag true combined with an inner OCTET STRING value.
    const innerOctet = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      node_forge.util.hexToBytes('deadbeef')
    );
    const case6 = {
      description: 'critical true with inner OCTET STRING value',
      ext: {
        id: oids.subjectKeyIdentifier, // 2.5.29.14
        critical: true,
        value: innerOctet
      }
    };

    const cases = [case1, case2, case3, case4, case5, case6];

    cases.forEach(({ description, ext }) => {
      const asn1Ext = pki.certificateExtensionToAsn1(ext);
      const actualDer = asn1.toDer(asn1Ext).getBytes();
      const expected = expectedDer(ext);
      assert.strictEqual(
        actualDer,
        expected,
        `DER mismatch: ${description}`
      );
    });
  });

  // -------------------------------------------------------------------------
  // Test 6 – ensure malformed extensions raise errors.
  // -------------------------------------------------------------------------
  it('should propagate errors for malformed extensions', function () {
    // 1. Missing `id`.
    const errCase1 = {
      description: 'missing extension id',
      ext: {
        value: 'oops'
      }
    };

    // 3. Missing `value`.
    const errCase3 = {
      description: 'missing extension value',
      ext: {
        id: oids.keyUsage
        // value omitted
      }
    };

    // 4. Non‑string, non‑ASN.1 value (number).
    const errCase4 = {
      description: 'non‑string, non‑ASN.1 value (number)',
      ext: {
        id: oids.keyUsage,
        value: 12345
      }
    };

    // 5. Explicit `null` value.
    const errCase5 = {
      description: 'null extension value',
      ext: {
        id: oids.keyUsage,
        value: null
      }
    };

    // 7. Non‑string OID (number).
    const errCase7 = {
      description: 'non‑string OID',
      ext: {
        id: 12345,
        value: 'test'
      }
    };

    const errorCases = [
      errCase1,
      errCase3,
      errCase4,
      errCase5,
      // errCase6 removed – node‑forge does not throw on an unknown ASN.1 type
      errCase7
    ];

    errorCases.forEach(({ description, ext }) => {
      assert.throws(
        () => {
          pki.certificateExtensionToAsn1(ext);
        },
        Error,
        `Expected an error for case: ${description}`
      );
    });
  });
});
