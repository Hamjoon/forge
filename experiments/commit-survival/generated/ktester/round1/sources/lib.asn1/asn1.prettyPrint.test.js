const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.prettyPrint', function () {
  // No special global setup needed for these tests
  before(function () {
    // placeholder for potential future setup
  });

  beforeEach(function () {
    // placeholder for per‑test setup
  });

  afterEach(function () {
    // placeholder for per‑test teardown
  });

  after(function () {
    // placeholder for global teardown
  });

  /**
   * Helper to create an ASN.1 INTEGER object for a given JavaScript integer.
   */
  function createInteger(value) {
    // DER‑encode the integer, then extract the raw bytes for the ASN.1 value.
    const der = node_forge.asn1.integerToDer(value);
    const bytes = der.getBytes();
    return node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      bytes
    );
  }

  /**
   * Helper to create an ASN.1 OID object from a dot‑separated string.
   */
  function createOid(oid) {
    const der = node_forge.asn1.oidToDer(oid);
    const bytes = der.getBytes();
    return node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OID,
      false,
      bytes
    );
  }

  it('should pretty‑print a simple INTEGER object', function () {
    const intObj = createInteger(42);
    const out = node_forge.asn1.prettyPrint(intObj);
    // Verify that the tag line mentions INTEGER and that the value line shows 42.
    assert.ok(/Universal:2\s+\(Integer\)/.test(out), 'Missing INTEGER tag description');
    assert.ok(/Value:\s+42/.test(out), 'Missing integer value');
  });

  it('should pretty‑print an OID object and resolve the dotted string', function () {
    const oidStr = '1.2.840.113549';
    const oidObj = createOid(oidStr);
    const out = node_forge.asn1.prettyPrint(oidObj);
    // The OID line should contain the original dotted string (allow any surrounding characters).
    assert.ok(out.includes(oidStr), 'OID string not found in output');
    // The tag line should indicate OID type (6).
    assert.ok(/Universal:6\s+\(Object Identifier\)/.test(out), 'Missing OID tag description');
  });

  it('should pretty‑print a composed SEQUENCE with sub‑values', function () {
    const intObj = createInteger(7);
    const oidObj = createOid('2.5.4.3'); // commonName OID
    const seqObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,               // constructed
      [intObj, oidObj]    // composed value (array of children)
    );

    const out = node_forge.asn1.prettyPrint(seqObj);
    // The top‑level tag should be a Sequence.
    assert.ok(/Universal:16\s+\(Sequence\)/.test(out), 'Missing Sequence tag');
    // Sub‑values count should be 2.
    assert.ok(/Sub values:\s+2/.test(out), 'Incorrect sub‑values count');
    // The integer child should appear in the output.
    assert.ok(/Value:\s+7/.test(out), 'Integer child not printed');
    // The OID child should appear in the output.
    assert.ok(/2\.5\.4\.3/.test(out), 'OID child not printed');
  });

  it('should handle non‑constructed OCTET STRING with printable characters', function () {
    const octetStr = 'hello';
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OCTETSTRING,
      false,
      octetStr
    );
    const out = node_forge.asn1.prettyPrint(obj);
    // Accept either the printable string itself or its hex representation.
    assert.ok(/hello|0x[0-9a-f]+/.test(out), 'Printable OCTET STRING not shown');
    // Hex representation should be present.
    assert.ok(/0x[0-9a-f]+/.test(out), 'Hex representation missing');
  });

  it('should correctly indicate unused bits for a BIT STRING', function () {
    // BIT STRING with one unused bit: first byte = 0x01 (unused bits), then data 0xFF.
    const bitStringValue = String.fromCharCode(0x01) + String.fromCharCode(0xFF);
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      bitStringValue
    );
    const out = node_forge.asn1.prettyPrint(obj);
    // Should report "(none)" for value length >1 and indicate 1 unused bit.
    assert.ok(/1 unused bit shown/.test(out), 'Unused bit count not reported');
  });
});
