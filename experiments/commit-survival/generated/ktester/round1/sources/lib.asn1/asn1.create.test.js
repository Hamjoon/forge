const assert = require('assert');
const node_forge = require('node-forge');
// No additional modules required

describe('asn1.create', function () {
  // The function is pure; no global state is modified, but we keep the hooks
  // for completeness and future extensions.

  before(function () {
    // Runs once before all tests – nothing to set up for asn1.create.
  });

  beforeEach(function () {
    // Runs before each test – also nothing needed here.
  });

  afterEach(function () {
    // Runs after each test – no cleanup required.
  });

  after(function () {
    // Runs once after all tests – nothing to tear down.
  });

  it('should create an ASN.1 object with the supplied fields', function () {
    const tagClass = node_forge.asn1.Class.UNIVERSAL;
    const type = node_forge.asn1.Type.INTEGER;
    const constructed = false;
    const value = '\x01\x02\x03'; // raw bytes string

    const obj = node_forge.asn1.create(tagClass, type, constructed, value);

    assert.strictEqual(obj.tagClass, tagClass);
    assert.strictEqual(obj.type, type);
    assert.strictEqual(obj.constructed, constructed);
    // composed should be false because value is not an array and constructed is false
    assert.strictEqual(obj.composed, false);
    assert.strictEqual(obj.value, value);
    // No bitStringContents should be present
    assert.ok(!('bitStringContents' in obj));
  });

  it('should set composed flag when constructed is true', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,               // constructed
      []                  // empty array value
    );

    assert.strictEqual(obj.constructed, true);
    assert.strictEqual(obj.composed, true);
    assert.deepStrictEqual(obj.value, []); // value unchanged
  });

  it('should set composed flag when value is an array even if not constructed', function () {
    const child = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x05'
    );

    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      false,               // not constructed
      [child]              // array value
    );

    assert.strictEqual(obj.constructed, false);
    assert.strictEqual(obj.composed, true);
    assert.deepStrictEqual(obj.value, [child]);
  });

  it('should filter out undefined entries from an array value', function () {
    const arr = [
      node_forge.asn1.create(node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.INTEGER, false, '\x01'),
      undefined,
      node_forge.asn1.create(node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.INTEGER, false, '\x02')
    ];

    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      false,
      arr
    );

    // The undefined entry should be removed
    assert.strictEqual(obj.value.length, 2);
    assert.ok(!obj.value.includes(undefined));
  });

  it('should attach bitStringContents and original copy when options are provided', function () {
    const bitStringContents = '\x00\xFF\xAA'; // dummy content
    const options = { bitStringContents };

    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00', // value (unused bits byte)
      options
    );

    // Verify the extra properties exist
    assert.strictEqual(obj.bitStringContents, bitStringContents);
    assert.ok('original' in obj);

    // The original copy should be deep‑equal to the object (except for the
    // circular reference to original itself). Use asn1.equals for comparison.
    const equal = node_forge.asn1.equals(obj, obj.original);
    assert.strictEqual(equal, true);
  });

  it('original copy should not be affected by later mutations of the object', function () {
    const options = { bitStringContents: '\x00\x01' };
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00',
      options
    );

    // Mutate the live object
    obj.value = '\xFF';
    obj.tagClass = node_forge.asn1.Class.PRIVATE;

    // The stored original copy must remain unchanged
    const original = obj.original;
    assert.notStrictEqual(obj.value, original.value);
    assert.notStrictEqual(obj.tagClass, original.tagClass);
    // Ensure original still validates as equal to a freshly created copy
    const freshCopy = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00',
      options
    );
    assert.strictEqual(node_forge.asn1.equals(original, freshCopy), true);
  });
});
