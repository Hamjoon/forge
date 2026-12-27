const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const pki = node_forge.pki;
const mdFactory = node_forge.md;

/**
 * Helper to build a minimal RDNSequence ASN.1 object.
 * @param {Array<{oid:string, value:string, tagClass?:number}>} attrs
 * @returns {Object} ASN.1 RDNSequence
 */
function buildRdn(attrs) {
  // each attribute becomes a SET containing a SEQUENCE (OID, value)
  const sets = attrs.map(attr => {
    const oidDer = asn1.oidToDer(attr.oid).getBytes();
    const valueTag = attr.tagClass || asn1.Type.PRINTABLESTRING;
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // type (OID)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              oidDer
            ),
            // value
            asn1.create(
              asn1.Class.UNIVERSAL,
              valueTag,
              false,
              attr.value
            )
          ]
        )
      ]
    );
  });

  // wrap the sets in a SEQUENCE (the RDNSequence)
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    sets
  );
}

describe('pki.RDNAttributesAsArray', function () {
  let rdn;
  let md;

  before(function () {
    // Build an RDN containing CN=Test and C=US
    rdn = buildRdn([
      { oid: pki.oids['commonName'], value: 'Test' },
      { oid: pki.oids['countryName'], value: 'US' }
    ]);
  });

  beforeEach(function () {
    // fresh message digest for each test that needs it
    md = mdFactory.sha1.create();
  });

  afterEach(function () {
    // nothing to clean up currently
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should convert an RDNSequence to an attribute array with names and shortNames', function () {
    const result = pki.RDNAttributesAsArray(rdn);
    // Expect two entries, order preserved
    assert.strictEqual(result.length, 2);

    const cn = result[0];
    assert.strictEqual(cn.type, pki.oids['commonName']);
    assert.strictEqual(cn.value, 'Test');
    assert.strictEqual(cn.name, 'commonName');
    assert.strictEqual(cn.shortName, 'CN');

    const c = result[1];
    assert.strictEqual(c.type, pki.oids['countryName']);
    assert.strictEqual(c.value, 'US');
    assert.strictEqual(c.name, 'countryName');
    assert.strictEqual(c.shortName, 'C');
  });

  it('should update the provided message digest with type OID and value', function () {
    // Run the function with a digest
    pki.RDNAttributesAsArray(rdn, md);

    // Compute expected digest manually: SHA-1 over concatenated strings
    const expected = mdFactory.sha1.create();
    // order: first attribute then second
    expected.update(pki.oids['commonName']);
    expected.update('Test');
    expected.update(pki.oids['countryName']);
    expected.update('US');

    assert.strictEqual(md.digest().toHex(), expected.digest().toHex());
  });

  it('should handle attribute values with non‑default tag classes (e.g., UTF8STRING)', function () {
    // Build an RDN where the value uses UTF8STRING tag
    const utf8Rdn = buildRdn([
      {
        oid: pki.oids['organizationName'],
        value: 'Føø Corp',
        tagClass: asn1.Type.UTF8
      }
    ]);

    const result = pki.RDNAttributesAsArray(utf8Rdn);
    assert.strictEqual(result.length, 1);
    const org = result[0];
    assert.strictEqual(org.type, pki.oids['organizationName']);
    assert.strictEqual(org.value, 'Føø Corp');
    assert.strictEqual(org.name, 'organizationName');
    assert.strictEqual(org.shortName, 'O');
    // The function records the original tag class
    assert.strictEqual(org.valueTagClass, asn1.Type.UTF8);
  });
});
