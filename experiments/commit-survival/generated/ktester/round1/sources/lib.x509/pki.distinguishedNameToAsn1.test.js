const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const pki = node_forge.pki;

const forge = node_forge;

describe('pki.distinguishedNameToAsn1', function () {
  // No global resources to initialise
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper that extracts a readable representation of the ASN.1 structure
   * produced by `distinguishedNameToAsn1`.  It returns an array of objects
   * where each object corresponds to one attribute in the DN:
   *   { oid: '<oid>', value: '<string>', tag: <asn1.Type> }
   */
  function decodeRDNSequence(rdnSeq) {
    // rdnSeq must be a SEQUENCE (the RDNSequence)
    assert.strictEqual(rdnSeq.type, asn1.Type.SEQUENCE);
    const attrs = [];

    // each element of the outer sequence is a SET (a RelativeDistinguishedName)
    rdnSeq.value.forEach(set => {
      assert.strictEqual(set.type, asn1.Type.SET);
      // each SET contains a single SEQUENCE (AttributeTypeAndValue)
      const attrSeq = set.value[0];
      assert.strictEqual(attrSeq.type, asn1.Type.SEQUENCE);
      const oidAsn1 = attrSeq.value[0];
      const valueAsn1 = attrSeq.value[1];
      const oid = asn1.derToOid(oidAsn1.value);
      const value = valueAsn1.value;
      attrs.push({ oid, value, tag: valueAsn1.type });
    });

    return attrs;
  }

  it('should encode a single attribute (CN) correctly', function () {
    // Build a minimal DN object
    const dn = {
      attributes: [{
        // OID for commonName
        type: pki.oids['commonName'],
        // human‑readable name (optional, not used by the encoder)
        name: 'commonName',
        // short name (optional)
        shortName: 'CN',
        // value to encode
        value: 'example.com',
        // Explicitly request a PrintableString (the default in _dnToAsn1 is
        // PRINTABLESTRING, but we set it explicitly to make the test clear)
        valueTagClass: asn1.Type.PRINTABLESTRING
      }]
    };

    const asn1Obj = pki.distinguishedNameToAsn1(dn);
    const decoded = decodeRDNSequence(asn1Obj);

    // Expect exactly one attribute
    assert.strictEqual(decoded.length, 1);
    const attr = decoded[0];

    // OID must match the commonName OID
    assert.strictEqual(attr.oid, pki.oids['commonName']);
    // Value must be the string we supplied
    assert.strictEqual(attr.value, 'example.com');
    // The tag class must be PrintableString (0x13)
    assert.strictEqual(attr.tag, asn1.Type.PRINTABLESTRING);
  });

  it('should preserve attribute order and support UTF8 strings', function () {
    const dn = {
      attributes: [
        {
          type: pki.oids['countryName'],
          name: 'countryName',
          shortName: 'C',
          value: 'US',
          valueTagClass: asn1.Type.PRINTABLESTRING
        },
        {
          type: pki.oids['organizationName'],
          name: 'organizationName',
          shortName: 'O',
          value: 'Acme Corp',
          // Use UTF8String to test non‑default tag handling
          valueTagClass: asn1.Type.UTF8
        },
        {
          type: pki.oids['commonName'],
          name: 'commonName',
          shortName: 'CN',
          value: 'www.example.org',
          // omit valueTagClass – the encoder will fall back to PRINTABLESTRING
        }
      ]
    };

    const asn1Obj = pki.distinguishedNameToAsn1(dn);
    const decoded = decodeRDNSequence(asn1Obj);

    // Three attributes should be present in the same order as supplied
    assert.strictEqual(decoded.length, 3);
    assert.strictEqual(decoded[0].oid, pki.oids['countryName']);
    assert.strictEqual(decoded[0].value, 'US');
    assert.strictEqual(decoded[0].tag, asn1.Type.PRINTABLESTRING);

    assert.strictEqual(decoded[1].oid, pki.oids['organizationName']);
    assert.strictEqual(decoded[1].value, 'Acme Corp');
    // UTF8String has a different ASN.1 type constant
    assert.strictEqual(decoded[1].tag, asn1.Type.UTF8);

    assert.strictEqual(decoded[2].oid, pki.oids['commonName']);
    assert.strictEqual(decoded[2].value, 'www.example.org');
    // default tag class is PrintableString
    assert.strictEqual(decoded[2].tag, asn1.Type.PRINTABLESTRING);
  });

  it('should round‑trip via asn1.toDer / asn1.fromDer', function () {
    const dn = {
      attributes: [
        {
          type: pki.oids['localityName'],
          name: 'localityName',
          shortName: 'L',
          value: 'San Francisco',
          valueTagClass: asn1.Type.PRINTABLESTRING
        },
        {
          type: pki.oids['stateOrProvinceName'],
          name: 'stateOrProvinceName',
          shortName: 'ST',
          value: 'California',
          valueTagClass: asn1.Type.UTF8
        }
      ]
    };

    const asn1Obj = pki.distinguishedNameToAsn1(dn);
    // Encode to DER and decode back – the structure should be identical
    const der = asn1.toDer(asn1Obj).getBytes();
    const decodedObj = asn1.fromDer(der);

    // The decoded object must be deep‑equal to the original ASN.1 object
    assert.deepStrictEqual(decodedObj, asn1Obj);
  });

});
