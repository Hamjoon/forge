let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.equals', function(done) {
    const asn1 = node_forge.asn1;

    // Simple equal objects (INTEGER)
    const intA = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, false, '01');
    const intB = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, false, '01');
    assert.strictEqual(asn1.equals(intA, intB), true, 'identical integers should be equal');

    // Different value
    const intC = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, false, '02');
    assert.strictEqual(asn1.equals(intA, intC), false, 'different integer values should not be equal');

    // Different tagClass
    const intDiffClass = asn1.create(asn1.Class.APPLICATION, asn1.Type.INTEGER, false, false, '01');
    assert.strictEqual(asn1.equals(intA, intDiffClass), false, 'different tagClass should not be equal');

    // Different type
    const boolObj = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false, false, '01');
    assert.strictEqual(asn1.equals(intA, boolObj), false, 'different type should not be equal');

    // Different constructed flag
    const constructedInt = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, true, false, '01');
    assert.strictEqual(asn1.equals(intA, constructedInt), false, 'different constructed flag should not be equal');

    // String comparison (function handles raw strings)
    assert.strictEqual(asn1.equals('hello', 'hello'), true, 'identical strings should be equal');
    assert.strictEqual(asn1.equals('hello', 'world'), false, 'different strings should not be equal');

    // Array comparison – equal arrays
    const arr1 = [intA, boolObj];
    const arr2 = [intB, boolObj];
    assert.strictEqual(asn1.equals(arr1, arr2), true, 'identical arrays should be equal');

    // Array comparison – different length
    const arrShort = [intA];
    assert.strictEqual(asn1.equals(arr1, arrShort), false, 'arrays of different length should not be equal');

    // Array comparison – different element
    const arrDiffElem = [intC, boolObj];
    assert.strictEqual(asn1.equals(arr1, arrDiffElem), false, 'arrays with different elements should not be equal');

    // BitString with bitStringContents – default (option not set)
    const bs1 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, false, '');
    const bs2 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, false, '');
    bs1.bitStringContents = 'FF';
    bs2.bitStringContents = '00';
    // Without option, bitStringContents is ignored
    assert.strictEqual(asn1.equals(bs1, bs2), true, 'bitStringContents ignored when option not set');

    // With includeBitStringContents option
    assert.strictEqual(
      asn1.equals(bs1, bs2, {includeBitStringContents: true}),
      false,
      'bitStringContents should be compared when option is true'
    );

    // Same bitStringContents with option
    const bs3 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, false, '');
    bs3.bitStringContents = 'FF';
    assert.strictEqual(
      asn1.equals(bs1, bs3, {includeBitStringContents: true}),
      true,
      'identical bitStringContents should be equal when option is true'
    );

    done();
  });
});