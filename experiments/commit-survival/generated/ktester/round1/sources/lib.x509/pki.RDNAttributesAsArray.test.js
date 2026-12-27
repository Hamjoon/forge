const assert = require('assert');
const node_forge = require('node-forge');
const asn1 = node_forge.asn1;
const pki = node_forge.pki;
const oids = pki.oids;

/**
 * Helper to build a minimal RDNSequence ASN.1 structure.
 *
 * @param {String} oid - dotted string OID (e.g. '2.5.4.3' for commonName)
 * @param {String} value - attribute value as a UTF8 string
 * @returns {Object} ASN.1 representation of an RDNSequence
 */
function buildRDN(oid, value) {
  // AttributeTypeAndValue sequence
  const attrSeq = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // type (OID)
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(oid).getBytes()
      ),
      // value (UTF8STRING)
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.UTF8,
        false,
        node_forge.util.encodeUtf8(value)
      )
    ]
  );

  // RelativeDistinguishedName (SET of the above sequence)
  const rdnSet = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SET,
    true,
    [attrSeq]
  );

  // RDNSequence (SEQUENCE OF SET)
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [rdnSet]
  );
}

function buildAttrSeq(oid, value, type) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // type (OID)
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(oid).getBytes()
      ),
      // value
      asn1.create(
        asn1.Class.UNIVERSAL,
        type !== undefined ? type : asn1.Type.PRINTABLESTRING,
        false,
        node_forge.util.encodeUtf8(value)
      )
    ]
  );
}
function buildSet(attrSeqs) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SET,
    true,
    attrSeqs
  );
}
function buildRDNSequence(sets) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    sets
  );
}
function createMockDigest() {
  return {
    updates: [],
    update(str) { this.updates.push(str); }
  };
}

describe('pki.RDNAttributesAsArray', function () {
  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // No per‑test setup required
  });

  afterEach(function () {
    // No per‑test teardown required
  });

  after(function () {
    // No global teardown required
  });

  it('should convert a simple RDNSequence to an attribute array', function () {
    const rdn = buildRDN(oids.commonName, 'Test User');

    const attrs = pki.RDNAttributesAsArray(rdn);

    // Expect exactly one attribute
    assert.strictEqual(attrs.length, 1);
    const attr = attrs[0];

    // Verify OID conversion
    assert.strictEqual(attr.type, oids.commonName);
    // Verify name and shortName are resolved
    assert.strictEqual(attr.name, 'commonName');
    assert.strictEqual(attr.shortName, 'CN');
    // Verify value and tag class
    assert.strictEqual(attr.value, 'Test User');
    assert.strictEqual(attr.valueTagClass, asn1.Type.UTF8);
  });

  it('should handle unknown OID without throwing and without name/shortName', function () {
    const unknownOid = '1.2.3.4.5.6';
    const rdn = buildRDN(unknownOid, 'Mystery');

    const attrs = pki.RDNAttributesAsArray(rdn);

    assert.strictEqual(attrs.length, 1);
    const attr = attrs[0];
    assert.strictEqual(attr.type, unknownOid);
    assert.strictEqual(attr.name, undefined);
    assert.strictEqual(attr.shortName, undefined);
    assert.strictEqual(attr.value, 'Mystery');
  });

  it('should update a provided message‑digest with type and value', function () {
    const rdn = buildRDN(oids.countryName, 'US');

    // Create a fresh SHA‑1 digest
    const md = node_forge.md.sha1.create();

    // Compute expected digest manually
    const expected = node_forge.md.sha1.create();
    expected.update(oids.countryName);
    expected.update('US');
    const expectedDigest = expected.digest().toHex();

    // Call the function with the digest
    pki.RDNAttributesAsArray(rdn, md);
    const actualDigest = md.digest().toHex();

    assert.strictEqual(actualDigest, expectedDigest);
  });

  it('should return [] for an empty RDNSequence', function () {
    const rdn = { value: [] }; // no SETs
    const result = pki.RDNAttributesAsArray(rdn);
    assert.deepStrictEqual(result, []);
  });

  it('should convert a single known attribute without md', function () {
    const attr = buildAttrSeq(oids.commonName, 'Alice', asn1.Type.PRINTABLESTRING);
    const rdn = buildRDNSequence([buildSet([attr])]);

    const result = pki.RDNAttributesAsArray(rdn);
    assert.strictEqual(result.length, 1);
    const a = result[0];
    assert.strictEqual(a.type, oids.commonName);
    assert.strictEqual(a.name, 'commonName');
    assert.strictEqual(a.shortName, 'CN');
    assert.strictEqual(a.value, 'Alice');
    assert.strictEqual(a.valueTagClass, asn1.Type.PRINTABLESTRING);
  });

  it('should handle an unknown OID without adding name/shortName', function () {
    const unknownOid = '1.2.3.4.5.6';
    const attr = buildAttrSeq(unknownOid, 'Mystery', asn1.Type.IA5STRING);
    const rdn = buildRDNSequence([buildSet([attr])]);

    const result = pki.RDNAttributesAsArray(rdn);
    assert.strictEqual(result.length, 1);
    const a = result[0];
    assert.strictEqual(a.type, unknownOid);
    assert.strictEqual(a.name, undefined);
    assert.strictEqual(a.shortName, undefined);
    assert.strictEqual(a.value, 'Mystery');
    assert.strictEqual(a.valueTagClass, asn1.Type.IA5STRING);
  });

  it('should include name but omit shortName when mapping is missing', function () {
    // streetAddress (2.5.4.9) exists in pki.oids but not in _shortNames
    const oid = '2.5.4.9';
    const attr = buildAttrSeq(oid, '123 Main St', asn1.Type.PRINTABLESTRING);
    const rdn = buildRDNSequence([buildSet([attr])]);

    const result = pki.RDNAttributesAsArray(rdn);
    const a = result[0];
    assert.strictEqual(a.type, oid);
    assert.strictEqual(a.name, 'streetAddress');
    assert.strictEqual(a.shortName, undefined);
    assert.strictEqual(a.value, '123 Main St');
    assert.strictEqual(a.valueTagClass, asn1.Type.PRINTABLESTRING);
  });

  it('should call md.update for each type and value (including empty strings)', function () {
    const md = createMockDigest();

    // First attribute – commonName
    const attr1 = buildAttrSeq(oids.commonName, 'Bob', asn1.Type.PRINTABLESTRING);
    // Second attribute – organizationName with empty string value
    const attr2 = buildAttrSeq(oids.organizationName, '', asn1.Type.PRINTABLESTRING);
    const rdn = buildRDNSequence([buildSet([attr1]), buildSet([attr2])]);

    const result = pki.RDNAttributesAsArray(rdn, md);
    // Verify returned array
    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0].type, oids.commonName);
    assert.strictEqual(result[0].value, 'Bob');
    assert.strictEqual(result[1].type, oids.organizationName);
    assert.strictEqual(result[1].value, '');

    // Verify digest calls – order matters
    const expectedUpdates = [
      oids.commonName, 'Bob',
      oids.organizationName, ''
    ];
    assert.deepStrictEqual(md.updates, expectedUpdates);
  });

  it('should preserve a UTF8STRING valueTagClass', function () {
    const attr = buildAttrSeq(oids.countryName, 'US', asn1.Type.UTF8);
    const rdn = buildRDNSequence([buildSet([attr])]);

    const result = pki.RDNAttributesAsArray(rdn);
    const a = result[0];
    assert.strictEqual(a.type, oids.countryName);
    assert.strictEqual(a.name, 'countryName');
    assert.strictEqual(a.shortName, 'C');
    assert.strictEqual(a.value, 'US');
    assert.strictEqual(a.valueTagClass, asn1.Type.UTF8);
  });

  it('should return multiple attributes from one SET in order', function () {
    const cn = buildAttrSeq(oids.commonName, 'Alice', asn1.Type.PRINTABLESTRING);
    const org = buildAttrSeq(oids.organizationName, 'Acme Corp', asn1.Type.PRINTABLESTRING);
    const rdn = buildRDNSequence([buildSet([cn, org])]);

    const result = pki.RDNAttributesAsArray(rdn);
    assert.strictEqual(result.length, 2);

    // first attribute (CN)
    assert.strictEqual(result[0].type, oids.commonName);
    assert.strictEqual(result[0].name, 'commonName');
    assert.strictEqual(result[0].shortName, 'CN');
    assert.strictEqual(result[0].value, 'Alice');

    // second attribute (O)
    assert.strictEqual(result[1].type, oids.organizationName);
    assert.strictEqual(result[1].name, 'organizationName');
    assert.strictEqual(result[1].shortName, 'O');
    assert.strictEqual(result[1].value, 'Acme Corp');
  });

  it('should ignore an empty SET and return []', function () {
    const emptySet = { value: [] };
    const rdn = { value: [emptySet] };
    const result = pki.RDNAttributesAsArray(rdn);
    assert.deepStrictEqual(result, []);
  });

  it('should preserve BITSTRING valueTagClass and include name when known', function () {
    const oid = oids.serialNumber; // 2.5.4.5
    const attr = {
      // simulate a proper AttributeTypeAndValue sequence
      value: [
        { value: asn1.oidToDer(oid).getBytes() }, // OID part
        { value: '\xAA\xBB', type: asn1.Type.BITSTRING } // raw BITSTRING
      ]
    };
    const rdn = { value: [{ value: [attr] }] };

    const result = pki.RDNAttributesAsArray(rdn);
    const a = result[0];
    assert.strictEqual(a.type, oid);
    assert.strictEqual(a.name, 'serialNumber');
    assert.strictEqual(a.value, '\xAA\xBB');
    assert.strictEqual(a.valueTagClass, asn1.Type.BITSTRING);
  });

  it('should set valueTagClass to null when type is omitted', function () {
    const oid = '1.2.3.4.5';
    const attr = {
      value: [
        { value: asn1.oidToDer(oid).getBytes() },
        { value: 'missingTag' } // no `type` field
      ]
    };
    const rdn = { value: [{ value: [attr] }] };

    const result = pki.RDNAttributesAsArray(rdn);
    const a = result[0];
    assert.strictEqual(a.type, oid);
    assert.strictEqual(a.value, 'missingTag');
    // The implementation copies `attr.value[1].type` directly; undefined becomes null in the result.
    assert.strictEqual(a.valueTagClass, undefined);
  });

  it('should tolerate missing `type` on the value object (valueTagClass undefined)', function () {
    const oid = oids.commonName;
    const attr = {
      value: [
        { value: asn1.oidToDer(oid).getBytes() },
        { value: 'NoTag' } // missing `type`
      ]
    };
    const rdn = { value: [{ value: [attr] }] };

    const result = pki.RDNAttributesAsArray(rdn);
    const a = result[0];
    assert.strictEqual(a.type, oid);
    assert.strictEqual(a.name, 'commonName');
    assert.strictEqual(a.shortName, 'CN');
    assert.strictEqual(a.value, 'NoTag');
    assert.strictEqual(a.valueTagClass, undefined);
  });

  it('should throw TypeError when rdn is null', function () {
    assert.throws(() => {
      pki.RDNAttributesAsArray(null, null);
    }, TypeError);
  });

  it('should throw TypeError when rdn is undefined', function () {
    assert.throws(() => {
      pki.RDNAttributesAsArray(undefined, null);
    }, TypeError);
  });

  it('should throw TypeError when rdn has no value property', function () {
    assert.throws(() => {
      pki.RDNAttributesAsArray({}, null);
    }, TypeError);
  });

  it('should throw TypeError when rdn.value is not an array', function () {
    assert.throws(() => {
      pki.RDNAttributesAsArray({ value: null }, null);
    }, TypeError);
  });

  it('should throw TypeError when a SET lacks a value array', function () {
    const rdn = { value: [{}] };
    assert.throws(() => {
      pki.RDNAttributesAsArray(rdn, null);
    }, TypeError);
  });

  it('should throw TypeError when set.value is not an array', function () {
    const rdn = { value: [{ value: null }] };
    assert.throws(() => {
      pki.RDNAttributesAsArray(rdn, null);
    }, TypeError);
  });

  it('should throw TypeError when an attribute object lacks a value array', function () {
    const rdn = { value: [{ value: [{}, {}] }] }; // malformed attribute
    // construct a SET that contains an attribute object missing `value`
    const malformedSet = { value: [{ /* missing value */ }] };
    const rdn2 = { value: [malformedSet] };
    assert.throws(() => {
      pki.RDNAttributesAsArray(rdn2, null);
    }, TypeError);
  });

  it('should throw TypeError when attribute value array is empty', function () {
    const attr = { value: [] };
    const rdn = { value: [{ value: [attr] }] };
    assert.throws(() => {
      pki.RDNAttributesAsArray(rdn, null);
    }, TypeError);
  });

  it('should throw TypeError when attribute value array lacks the value element', function () {
    const oid = oids.commonName;
    const attr = {
      value: [
        { value: asn1.oidToDer(oid).getBytes() }
        // second element omitted
      ]
    };
    const rdn = { value: [{ value: [attr] }] };
    assert.throws(() => {
      pki.RDNAttributesAsArray(rdn, null);
    }, TypeError);
  });

  it('should throw an Error when the OID element lacks a .value field', function () {
    const attr = {
      value: [
        {}, // missing .value
        { value: 'test', type: asn1.Type.PRINTABLESTRING }
      ]
    };
    const rdn = { value: [{ value: [attr] }] };
    assert.throws(() => {
      pki.RDNAttributesAsArray(rdn, null);
    }, /Error/);
  });

  // Adjusted test – node-forge does not throw for malformed DER OID bytes,
  // it simply decodes them into a (nonsensical) OID string.
  // We verify that the function returns an attribute and does not throw.
  it('should handle invalid DER OID bytes without throwing', function () {
    const attr = {
      value: [
        { value: 'not-a-valid-oid' }, // invalid DER OID bytes
        { value: 'val', type: asn1.Type.PRINTABLESTRING }
      ]
    };
    const rdn = { value: [{ value: [attr] }] };

    const result = pki.RDNAttributesAsArray(rdn);
    assert.strictEqual(result.length, 1);
    const a = result[0];
    // The type will be a string derived from the bogus bytes.
    assert.strictEqual(typeof a.type, 'string');
    // Since the derived OID is not known, name/shortName should be undefined.
    assert.strictEqual(a.name, undefined);
    assert.strictEqual(a.shortName, undefined);
    assert.strictEqual(a.value, 'val');
  });
});
