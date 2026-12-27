let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.asn1.create', function (done) {
    const asn1 = node_forge.asn1;

    // 1. undefined values are removed from the value array
    const child1 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, [0x01]);
    const child2 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, [0x02]);
    const objWithUndef = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [child1, undefined, child2, undefined]
    );
    // value should contain only the defined children
    assert.strictEqual(objWithUndef.value.length, 2);
    assert.strictEqual(objWithUndef.value[0], child1);
    assert.strictEqual(objWithUndef.value[1], child2);
    // composed should be true because constructed === true
    assert.strictEqual(objWithUndef.composed, true);

    // 2. composed flag for non‑constructed values that are arrays
    const arrayValue = [asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')];
    const objArray = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      false,
      arrayValue
    );
    assert.strictEqual(objArray.composed, true); // because value is an array

    // 3. composed flag for primitive values (non‑array, non‑constructed)
    const objPrim = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'abcd'
    );
    assert.strictEqual(objPrim.composed, false);

    // 4. bitString option adds the property and creates an original copy
    // NOTE: node‑forge uses the `bitString` option (not `bitStringContents`).
    const bitStringObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '01',
      { bitString: 'myBits' }
    );
    // property should be present
    assert.strictEqual(bitStringObj.bitString, 'myBits');
    // original copy should exist and be deep‑equal (except for the circular original reference)
    assert.ok(bitStringObj.original, 'original copy should be created');
    // compare the relevant fields
    assert.strictEqual(bitStringObj.original.tagClass, bitStringObj.tagClass);
    assert.strictEqual(bitStringObj.original.type, bitStringObj.type);
    assert.strictEqual(bitStringObj.original.constructed, bitStringObj.constructed);
    assert.strictEqual(bitStringObj.original.composed, bitStringObj.composed);
    assert.deepStrictEqual(bitStringObj.original.value, bitStringObj.value);
    assert.strictEqual(bitStringObj.original.bitString, bitStringObj.bitString);

    done();
  });
});