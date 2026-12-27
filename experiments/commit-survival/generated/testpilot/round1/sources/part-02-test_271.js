let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.asn1.create', function(done) {
    const asn1 = node_forge.asn1;

    // 1. undefined values should be removed from the array
    const obj1 = asn1.create(0, 2, false, [1, undefined, 3]);
    assert.deepStrictEqual(obj1.value, [1, 3], 'undefined entries must be filtered out');

    // 2. `composed` flag should be true when `constructed` is true
    const child = asn1.create(0, 2, false, [0x00]);
    const obj2 = asn1.create(0, 16, true, [child]);
    assert.strictEqual(obj2.composed, true, '`constructed` true should set `composed` true');

    // 3. `composed` flag should also be true when value is an array (even if not constructed)
    const obj3 = asn1.create(0, 2, false, [0x01, 0x02, 0x03]);
    assert.strictEqual(obj3.composed, true, 'array value should set `composed` true');

    // 4. `bitStringContents` option should be attached and an original copy created
    const bitContent = '010101';
    const obj4 = asn1.create(0, 3, false, [0x00], { bitStringContents: bitContent });
    assert.strictEqual(obj4.bitStringContents, bitContent, '`bitStringContents` must be stored');
    assert.ok(obj4.original, 'original copy should be created when `bitStringContents` is supplied');

    // Verify that the original copy matches the object at creation time
    const originalCopy = obj4.original;
    assert.deepStrictEqual(originalCopy.value, obj4.value, 'original copy must match initial value');
    assert.deepStrictEqual(originalCopy.bitStringContents, obj4.bitStringContents, 'original copy must match bitStringContents');

    // Mutate the object and ensure the original stays unchanged
    obj4.value = [0xFF];
    assert.notDeepStrictEqual(obj4.value, originalCopy.value, 'original copy must remain unchanged after mutation');

    done();
  });
});