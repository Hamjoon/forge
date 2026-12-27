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

    // The copy should contain all the same fields *except* `bitStringContents`,
    // which node‑forge omits by default.
    assert.strictEqual(copy.tagClass, original.tagClass);
    assert.strictEqual(copy.type, original.type);
    assert.strictEqual(copy.constructed, original.constructed);
    assert.strictEqual(copy.composed, original.composed);
    assert.deepStrictEqual(copy.value, original.value);
    // `bitStringContents` is omitted unless explicitly requested.
    assert.strictEqual(copy.bitStringContents, undefined);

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
    // array itself should be a new instance
    assert.notStrictEqual(arrCopy, arr);
    // first element (object) should be a new copy, not the original reference
    assert.notStrictEqual(arrCopy[0], original);
    // second element (string) should be the same primitive value
    assert.strictEqual(arrCopy[1], str);

    // Verify the copied object inside the array matches the original except for
    // the omitted `bitStringContents`.
    const copiedObj = arrCopy[0];
    assert.strictEqual(copiedObj.tagClass, original.tagClass);
    assert.strictEqual(copiedObj.type, original.type);
    assert.strictEqual(copiedObj.constructed, original.constructed);
    assert.strictEqual(copiedObj.composed, original.composed);
    assert.deepStrictEqual(copiedObj.value, original.value);
    assert.strictEqual(copiedObj.bitStringContents, undefined);

    // 4. Copy with options.excludeBitStringContents = true
    const copyNoBits = node_forge.asn1.copy(original, {excludeBitStringContents: true});
    // bitStringContents should be omitted (same as default behaviour)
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