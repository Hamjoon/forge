let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.fromDer', function(done) {
    // Helper to create a DER-encoded INTEGER 5
    const derInteger = String.fromCharCode(0x02, 0x01, 0x05); // Tag, Length, Value

    // 1. Default options – should parse correctly
    const asn1Obj = node_forge.asn1.fromDer(derInteger);
    assert.strictEqual(asn1Obj.type, 0x02, 'type should be INTEGER (0x02)');
    assert.strictEqual(asn1Obj.value.charCodeAt(0), 5, 'value should be 0x05');

    // 2. Pass a string (already a string) – same result
    const asn1FromString = node_forge.asn1.fromDer(derInteger);
    assert.deepStrictEqual(asn1FromString, asn1Obj, 'parsing from string should be identical');

    // 3. Pass a Buffer (node-forge Buffer) – same result
    const buf = node_forge.util.createBuffer(derInteger);
    const asn1FromBuffer = node_forge.asn1.fromDer(buf);
    assert.deepStrictEqual(asn1FromBuffer, asn1Obj, 'parsing from Buffer should be identical');

    // 4. Boolean options (strict = false) – should still parse correctly
    const asn1BoolOpt = node_forge.asn1.fromDer(derInteger, false);
    assert.strictEqual(asn1BoolOpt.type, 0x02, 'boolean option should not affect parsing');

    // 5. parseAllBytes = false – extra trailing byte should be ignored, no error
    const derWithExtra = derInteger + String.fromCharCode(0x00);
    const asn1NoError = node_forge.asn1.fromDer(derWithExtra, { parseAllBytes: false });
    assert.strictEqual(asn1NoError.type, 0x02, 'should parse first object even with extra bytes when parseAllBytes is false');

    // 6. parseAllBytes = true (default) – extra trailing byte should cause an error
    try {
      node_forge.asn1.fromDer(derWithExtra); // default parseAllBytes = true
      assert.fail('Expected an error due to leftover bytes, but none was thrown');
    } catch (err) {
      assert.ok(err instanceof Error, 'Error should be thrown for leftover bytes');
      assert.strictEqual(err.message, 'Unparsed DER bytes remain after ASN.1 parsing.');
      // original byte count should be 3 (the integer) + 1 (extra) = 4
      assert.strictEqual(err.byteCount, 4, 'error.byteCount should reflect original length');
      // remaining bytes after parsing the integer should be 1
      assert.strictEqual(err.remaining, 1, 'error.remaining should be the number of leftover bytes');
    }

    done();
  });
});