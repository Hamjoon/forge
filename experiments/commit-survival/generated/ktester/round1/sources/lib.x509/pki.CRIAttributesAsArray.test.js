const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const pki = node_forge.pki;
const oids = pki.oids;

/**
 * Helper to build a CRI attribute ASN.1 SEQUENCE.
 *
 * @param {string} oid - the attribute type OID.
 * @param {Array<string>} values - array of string values for the attribute.
 * @returns {Object} ASN.1 object representing the attribute.
 */
function buildAttribute(oid, values) {
  // type OID node
  const typeNode = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OID,
    false,
    asn1.oidToDer(oid).getBytes()
  );

  // SET of values – each value is a UTF8String (type 12)
  const setNode = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SET,
    true,
    values.map(v =>
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.UTF8,
        false,
        v
      )
    )
  );

  // whole attribute SEQUENCE
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [typeNode, setNode]
  );
}

describe('pki.CRIAttributesAsArray', function () {
  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Nothing to initialise per test.
  });

  afterEach(function () {
    // No cleanup needed.
  });

  after(function () {
    // No global teardown required.
  });

  it('should convert a single known attribute to an object with name and shortName', function () {
    // commonName OID -> "CN"
    const cnOid = oids.commonName; // "2.5.4.3"
    const attr = buildAttribute(cnOid, ['Test Subject']);

    const result = pki.CRIAttributesAsArray([attr]);

    assert.strictEqual(result.length, 1);
    const obj = result[0];
    assert.strictEqual(obj.type, cnOid);
    assert.strictEqual(obj.value, 'Test Subject');
    assert.strictEqual(obj.name, 'commonName');
    assert.strictEqual(obj.shortName, 'CN');
  });

  it('should return multiple objects when an attribute contains multiple values', function () {
    // emailAddress OID -> "E"
    const emailOid = oids.emailAddress; // "1.2.840.113549.1.9.1"
    const attr = buildAttribute(emailOid, ['alice@example.com', 'bob@example.com']);

    const result = pki.CRIAttributesAsArray([attr]);

    assert.strictEqual(result.length, 2);
    // first value
    assert.strictEqual(result[0].type, emailOid);
    assert.strictEqual(result[0].value, 'alice@example.com');
    assert.strictEqual(result[0].name, 'emailAddress');
    assert.strictEqual(result[0].shortName, 'E');
    // second value
    assert.strictEqual(result[1].type, emailOid);
    assert.strictEqual(result[1].value, 'bob@example.com');
    assert.strictEqual(result[1].name, 'emailAddress');
    assert.strictEqual(result[1].shortName, 'E');
  });

  it('should handle unknown OIDs without adding name/shortName', function () {
    const unknownOid = '1.2.3.4.5.6';
    const attr = buildAttribute(unknownOid, ['some value']);

    const result = pki.CRIAttributesAsArray([attr]);

    assert.strictEqual(result.length, 1);
    const obj = result[0];
    assert.strictEqual(obj.type, unknownOid);
    assert.strictEqual(obj.value, 'some value');
    assert.strictEqual(obj.name, undefined);
    assert.strictEqual(obj.shortName, undefined);
  });
});
