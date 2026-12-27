const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.copy', function () {
  let simpleObj;
  let bitStringObj;
  let nestedArray;

  // Runs once before all tests
  before(function () {
    // No global setup required for these tests
  });

  // Runs before each test – create fresh objects to avoid cross‑test pollution
  beforeEach(function () {
    // a plain ASN.1 object without bitStringContents
    simpleObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01\x02\x03' // raw value bytes
    );

    // a BIT STRING object that includes `bitStringContents`
    bitStringObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xFF', // value (first byte = unused bits)
      { bitStringContents: '\x00\xFF' }
    );

    // an array of ASN.1 objects (no plain primitives) to test recursive copying
    nestedArray = [
      // element 0
      node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.INTEGER,
        false,
        '\x01\x02\x03'
      ),
      // element 1
      node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.OCTETSTRING,
        false,
        'data'
      ),
      // element 2 – will be mutated in a test
      node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.NULL,
        false,
        ''
      ),
      // element 3 – nested array containing another ASN.1 object
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.BITSTRING,
          false,
          '\x00\xFF',
          { bitStringContents: '\x00\xFF' }
        )
      ]
    ];
  });

  // Runs after each test – nothing to clean up for these pure‑memory objects
  afterEach(function () {
    // No teardown needed
  });

  after(function () {
    // No global teardown needed
  });

  it('should return the same string when copying a string', function () {
    const src = 'hello world';
    const copy = node_forge.asn1.copy(src);
    assert.strictEqual(copy, src);
  });

  it('should deep‑copy an array, preserving structure but not references', function () {
    const copy = node_forge.asn1.copy(nestedArray);
    // The copy should be deeply equal
    assert.deepStrictEqual(copy, nestedArray);
    // Modifying the copy must not affect the original
    copy[2].value = 'modified';
    assert.notStrictEqual(copy[2].value, nestedArray[2].value);
  });

  it('should copy a simple ASN.1 object correctly', function () {
    const copy = node_forge.asn1.copy(simpleObj);
    // Objects should be equal according to forge's equals implementation
    assert.ok(node_forge.asn1.equals(simpleObj, copy));
    // They must not be the same reference
    assert.notStrictEqual(copy, simpleObj);
  });

  it('should copy bitStringContents when no exclude option is given', function () {
    // Explicitly request inclusion (default behaviour may vary across versions)
    const copy = node_forge.asn1.copy(bitStringObj, { excludeBitStringContents: false });
    assert.ok(node_forge.asn1.equals(bitStringObj, copy));
    // bitStringContents must be present and equal
    assert.strictEqual(copy.bitStringContents, bitStringObj.bitStringContents);
  });

  it('should omit bitStringContents when excludeBitStringContents option is true', function () {
    const copy = node_forge.asn1.copy(bitStringObj, { excludeBitStringContents: true });
    assert.ok(node_forge.asn1.equals(bitStringObj, copy, { includeBitStringContents: false }));
    // The property should simply be missing on the copy
    assert.strictEqual(copy.bitStringContents, undefined);
  });

  it('should recursively copy objects inside an array', function () {
    const copy = node_forge.asn1.copy(nestedArray);
    // Ensure each ASN.1 element inside the array is a distinct object
    const originalInner = nestedArray[2];
    const copiedInner = copy[2];
    assert.notStrictEqual(copiedInner, originalInner);
    assert.ok(node_forge.asn1.equals(originalInner, copiedInner));

    // Deeply nested array element
    const originalDeep = nestedArray[3][0];
    const copiedDeep = copy[3][0];
    assert.notStrictEqual(copiedDeep, originalDeep);
    assert.ok(node_forge.asn1.equals(originalDeep, copiedDeep));
  });
});
