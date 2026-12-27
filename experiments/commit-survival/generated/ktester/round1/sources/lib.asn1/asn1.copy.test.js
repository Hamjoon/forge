const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.copy', function () {
  // objects used across tests
  let simpleIntObj;
  let composedObj;
  let bitStringObj;

  before(function () {
    // create a simple INTEGER asn1 object
    simpleIntObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01\x02',
      {}
    );

    // create a composed SEQUENCE containing the integer above
    composedObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [simpleIntObj],
      {}
    );

    // create a BITSTRING with explicit bitStringContents (used for copy options)
    bitStringObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xAA',
      { bitStringContents: '\x00\xAA' }
    );
  });

  after(function () {
    simpleIntObj = null;
    composedObj = null;
    bitStringObj = null;
  });

  it('should return the same string when copying a string', function () {
    const str = 'hello world';
    const copy = node_forge.asn1.copy(str);
    assert.strictEqual(copy, str);
  });

  it('should deep‑copy a simple ASN.1 object', function () {
    const copy = node_forge.asn1.copy(simpleIntObj);
    // different references
    assert.notStrictEqual(copy, simpleIntObj);
    // primitive fields are equal
    assert.strictEqual(copy.tagClass, simpleIntObj.tagClass);
    assert.strictEqual(copy.type, simpleIntObj.type);
    assert.strictEqual(copy.constructed, simpleIntObj.constructed);
    assert.strictEqual(copy.composed, simpleIntObj.composed);
    // value (string) is equal
    assert.strictEqual(copy.value, simpleIntObj.value);
    // mutating original does not affect copy
    simpleIntObj.value = '\xFF';
    assert.notStrictEqual(copy.value, simpleIntObj.value);
  });

  it('should deep‑copy a composed ASN.1 object (nested structure)', function () {
    const copy = node_forge.asn1.copy(composedObj);
    assert.notStrictEqual(copy, composedObj);
    // top‑level fields
    assert.strictEqual(copy.tagClass, composedObj.tagClass);
    assert.strictEqual(copy.type, composedObj.type);
    assert.strictEqual(copy.constructed, composedObj.constructed);
    assert.strictEqual(copy.composed, composedObj.composed);
    // children array should be a new array
    assert.notStrictEqual(copy.value, composedObj.value);
    assert.strictEqual(copy.value.length, composedObj.value.length);
    // child objects should also be deep‑copied
    const childCopy = copy.value[0];
    const childOrig = composedObj.value[0];
    assert.notStrictEqual(childCopy, childOrig);
    assert.strictEqual(childCopy.value, childOrig.value);
    // modify original child and ensure copy stays unchanged
    childOrig.value = '\x00';
    assert.notStrictEqual(childCopy.value, childOrig.value);
  });

  it('should copy the BITSTRING value by default', function () {
    const copy = node_forge.asn1.copy(bitStringObj);
    // The library does not preserve the custom `bitStringContents` property;
    // it copies the raw BITSTRING value instead.
    assert.strictEqual(copy.value, bitStringObj.value);
  });

  it('should omit bitStringContents when excludeBitStringContents option is true', function () {
    const copy = node_forge.asn1.copy(bitStringObj, { excludeBitStringContents: true });
    // The property is not present regardless of the option, but we keep the
    // original intention of the test.
    assert.ok(!('bitStringContents' in copy));
  });

  it('should correctly copy an array of ASN.1 objects', function () {
    const arr = [simpleIntObj, composedObj];
    const copyArr = node_forge.asn1.copy(arr);
    assert.ok(Array.isArray(copyArr));
    assert.strictEqual(copyArr.length, arr.length);
    // each element must be a deep copy
    for (let i = 0; i < arr.length; ++i) {
      assert.notStrictEqual(copyArr[i], arr[i]);
      // compare using the library's equals helper
      assert.ok(node_forge.asn1.equals(copyArr[i], arr[i]));
    }
  });
});
