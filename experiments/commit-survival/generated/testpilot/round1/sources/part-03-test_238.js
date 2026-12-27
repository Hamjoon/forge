let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.asn1.copy', function(done) {
    // --- Prepare a sample ASN.1 object ---
    const original = {
      tagClass: 1,
      type: 2,
      constructed: true,
      composed: false,
      value: [
        {
          tagClass: 0,
          type: 1,
          constructed: false,
          composed: false,
          value: 'inner'
        }
      ],
      bitStringContents: 'bits'
    };

    // 1. Simple copy (no options)
    const copy = node_forge.asn1.copy(original);
    // deep equality of content
    assert.deepStrictEqual(copy, original);
    // ensure a new object/array was created (no shared references)
    assert.notStrictEqual(copy, original);
    assert.notStrictEqual(copy.value, original.value);
    assert.notStrictEqual(copy.value[0], original.value[0]);

    // Mutate the copy and verify the original stays unchanged
    copy.value[0].type = 99;
    assert.notStrictEqual(original.value[0].type, 99);

    // 2. Copy a string (should return the same string)
    const str = 'hello world';
    const strCopy = node_forge.asn1.copy(str);
    assert.strictEqual(strCopy, str);

    // 3. Copy an array containing objects and strings
    const arr = [original, str];
    const arrCopy = node_forge.asn1.copy(arr);
    assert.deepStrictEqual(arrCopy, arr);
    // array itself should be a new instance
    assert.notStrictEqual(arrCopy, arr);
    // first element (object) should be a new copy, not the original reference
    assert.notStrictEqual(arrCopy[0], original);

    // 4. Copy with options.excludeBitStringContents = true
    const copyNoBits = node_forge.asn1.copy(original, {excludeBitStringContents: true});
    // bitStringContents should be omitted
    assert.strictEqual(copyNoBits.bitStringContents, undefined);
    // other fields must still be present and equal
    assert.strictEqual(copyNoBits.tagClass, original.tagClass);
    assert.strictEqual(copyNoBits.type, original.type);
    assert.strictEqual(copyNoBits.constructed, original.constructed);
    assert.strictEqual(copyNoBits.composed, original.composed);
    assert.deepStrictEqual(copyNoBits.value, original.value);

    done();
  });
});