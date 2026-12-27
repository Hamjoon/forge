const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.create', function () {
  // reusable constants
  let UNIVERSAL, INTEGER, BITSTRING;

  before(function () {
    // Grab enum values once the library is loaded
    UNIVERSAL = node_forge.asn1.Class.UNIVERSAL;
    INTEGER = node_forge.asn1.Type.INTEGER;
    BITSTRING = node_forge.asn1.Type.BITSTRING;
  });

  it('should create a primitive ASN.1 object with correct flags', function () {
    const value = '\x01\x02\x03'; // raw bytes for an INTEGER
    const obj = node_forge.asn1.create(UNIVERSAL, INTEGER, false, value);

    // basic properties
    assert.strictEqual(obj.tagClass, UNIVERSAL);
    assert.strictEqual(obj.type, INTEGER);
    assert.strictEqual(obj.constructed, false);
    // because constructed is false and value is a string, composed should be false
    assert.strictEqual(obj.composed, false);
    // value should be exactly what we passed
    assert.strictEqual(obj.value, value);
  });

  it('should set composed flag when constructed is true', function () {
    const child = node_forge.asn1.create(UNIVERSAL, INTEGER, false, '\x01');
    const obj = node_forge.asn1.create(
      UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [child]
    );

    assert.strictEqual(obj.constructed, true);
    // constructed objects are always considered composed
    assert.strictEqual(obj.composed, true);
    // value should be an array containing the child
    assert.ok(Array.isArray(obj.value));
    assert.strictEqual(obj.value.length, 1);
    assert.strictEqual(obj.value[0], child);
  });

  it('should filter out undefined entries from an array value', function () {
    const child1 = node_forge.asn1.create(UNIVERSAL, INTEGER, false, '\x01');
    const child2 = node_forge.asn1.create(UNIVERSAL, INTEGER, false, '\x02');
    const rawArray = [child1, undefined, child2, undefined];
    const obj = node_forge.asn1.create(
      UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      rawArray
    );

    // undefined entries must be removed
    assert.strictEqual(obj.value.length, 2);
    assert.deepStrictEqual(obj.value, [child1, child2]);
  });

  it('should correctly create a BITSTRING primitive', function () {
    const bitStringValue = '\x00\xFF\xAA'; // first byte is unused‑bits count (0)
    // Note: the current version of node‑forge does not support the
    // `options` argument for `asn1.create`, so we only verify the basic
    // properties of the created object.
    const obj = node_forge.asn1.create(UNIVERSAL, BITSTRING, false, bitStringValue);

    // Verify fundamental fields
    assert.strictEqual(obj.tagClass, UNIVERSAL);
    assert.strictEqual(obj.type, BITSTRING);
    assert.strictEqual(obj.constructed, false);
    assert.strictEqual(obj.composed, false);
    assert.strictEqual(obj.value, bitStringValue);
  });
});
