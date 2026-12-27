/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.asn1.validate', function (done) {
    // Create a simple INTEGER ASN.1 object.
    // Use forge.util.hexToBytes to provide a proper binary string value.
    const intObj = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.INTEGER,
      false,
      null,
      forge.util.hexToBytes('01') // binary string representing the integer 1
    );

    // Positive test: validate against the correct type name.
    const ok = forge.asn1.validate(intObj, 'INTEGER');
    assert.strictEqual(ok, true, 'INTEGER should validate successfully');

    // Negative test: validate against an incorrect type name.
    const errors = [];
    const notOk = forge.asn1.validate(intObj, 'SEQUENCE', null, errors);
    assert.strictEqual(notOk, false, 'INTEGER should not validate as SEQUENCE');
    assert.ok(errors.length > 0, 'Errors should be reported for mismatched validation');

    done();
  });
});