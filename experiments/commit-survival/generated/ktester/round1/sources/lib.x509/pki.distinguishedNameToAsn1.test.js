const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.distinguishedNameToAsn1', function () {
  let pki, asn1, oids, util;

  // -------------------------------------------------------------------------
  // Hook: run once before all tests
  // -------------------------------------------------------------------------
  before(function () {
    // expose frequently‑used namespaces for readability
    pki = node_forge.pki;
    asn1 = node_forge.asn1;
    oids = pki.oids;
    util = node_forge.util;
  });

  // -------------------------------------------------------------------------
  // Hook: run before each test – currently no per‑test state is required
  // -------------------------------------------------------------------------
  beforeEach(function () {});

  // -------------------------------------------------------------------------
  // Hook: run after each test – currently no cleanup is required
  // -------------------------------------------------------------------------
  afterEach(function () {});

  // -------------------------------------------------------------------------
  // Hook: run once after all tests – currently no global teardown needed
  // -------------------------------------------------------------------------
  after(function () {});

  // -------------------------------------------------------------------------
  // Test 1 – basic conversion of a DN with two attributes
  // -------------------------------------------------------------------------
  it('should convert a DN with commonName and countryName to proper ASN.1', function () {
    const dn = {
      attributes: [
        {
          name: 'commonName',
          value: 'Test User',
          type: oids['commonName']
        },
        {
          name: 'countryName',
          value: 'US',
          type: oids['countryName']
        }
      ]
    };

    const asn1Obj = pki.distinguishedNameToAsn1(dn);

    // top‑level RDNSequence is a SEQUENCE
    assert.strictEqual(asn1Obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(asn1Obj.type, asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.constructed, true);
    assert.strictEqual(asn1Obj.value.length, 2);

    // Helper to verify each attribute set
    function verifySet(set, expectedAttr) {
      // each set is a SET containing a single SEQUENCE
      assert.strictEqual(set.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(set.type, asn1.Type.SET);
      assert.strictEqual(set.constructed, true);
      assert.strictEqual(set.value.length, 1);

      const seq = set.value[0];
      // the SEQUENCE holds OID + value
      assert.strictEqual(seq.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(seq.type, asn1.Type.SEQUENCE);
      assert.strictEqual(seq.constructed, true);
      assert.strictEqual(seq.value.length, 2);

      const oidNode = seq.value[0];
      const valueNode = seq.value[1];

      // OID node
      assert.strictEqual(oidNode.type, asn1.Type.OID);
      assert.strictEqual(oidNode.tagClass, asn1.Class.UNIVERSAL);
      const expectedOidBytes = asn1.oidToDer(expectedAttr.type).getBytes();
      assert.strictEqual(oidNode.value, expectedOidBytes);

      // Value node – default tag class is PRINTABLESTRING
      assert.strictEqual(valueNode.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(valueNode.type, asn1.Type.PRINTABLESTRING);
      assert.strictEqual(valueNode.value, expectedAttr.value);
    }

    // Verify first attribute (commonName)
    verifySet(asn1Obj.value[0], dn.attributes[0]);
    // Verify second attribute (countryName)
    verifySet(asn1Obj.value[1], dn.attributes[1]);
  });

  // -------------------------------------------------------------------------
  // Test 2 – attribute with explicit UTF8 valueTagClass
  // -------------------------------------------------------------------------
  it('should honour valueTagClass when provided (UTF8 example)', function () {
    const utf8Value = 'Üñïçødë';
    const dn = {
      attributes: [
        {
          name: 'organizationName',
          value: utf8Value,
          type: oids['organizationName'],
          // request UTF8 encoding for the attribute value
          valueTagClass: asn1.Type.UTF8
        }
      ]
    };

    const asn1Obj = pki.distinguishedNameToAsn1(dn);

    // Single SET expected
    assert.strictEqual(asn1Obj.value.length, 1);
    const set = asn1Obj.value[0];
    const seq = set.value[0];
    const valueNode = seq.value[1];

    // Verify that the tag class matches the request
    assert.strictEqual(valueNode.type, asn1.Type.UTF8);
    // The value should be UTF‑8 encoded bytes, not the raw JS string
    const expectedBytes = util.encodeUtf8(utf8Value);
    assert.strictEqual(valueNode.value, expectedBytes);
  });

  // -------------------------------------------------------------------------
  // Test 3 – empty attribute list yields an empty SEQUENCE
  // -------------------------------------------------------------------------
  it('should return an empty SEQUENCE when DN has no attributes', function () {
    const dn = { attributes: [] };
    const asn1Obj = pki.distinguishedNameToAsn1(dn);

    assert.strictEqual(asn1Obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(asn1Obj.type, asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.constructed, true);
    // No SETs inside the sequence
    assert.strictEqual(asn1Obj.value.length, 0);
  });
});
