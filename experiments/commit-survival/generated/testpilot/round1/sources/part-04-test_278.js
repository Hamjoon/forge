let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.asn1.validate', function(done) {
    // 1. Simple exact match (INTEGER)
    const intObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '01' // dummy value
    );
    const intSchema = {
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.INTEGER,
      constructed: false,
      name: 'int'
    };
    assert.strictEqual(node_forge.asn1.validate(intObj, intSchema, null, null), true);

    // 2. Tag mismatch should return false and populate errors
    const errors = [];
    const wrongSchema = {
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.OCTETSTRING, // expecting OCTETSTRING instead of INTEGER
      constructed: false,
      name: 'octet'
    };
    assert.strictEqual(node_forge.asn1.validate(intObj, wrongSchema, null, errors), false);
    assert.ok(errors.length > 0);
    assert.ok(errors[0].includes('Expected type'));

    // 3. Sequence with an optional child – present optional child is skipped correctly
    const seqObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          '02'
        )
      ]
    );
    const seqSchema = {
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      name: 'seq',
      value: [
        {
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false,
          name: 'int1'
        },
        {
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false,
          optional: true,
          name: 'int2' // optional element not present in seqObj
        }
      ]
    };
    assert.strictEqual(node_forge.asn1.validate(seqObj, seqSchema, null, null), true);

    // 4. Required child missing – validation should fail and report the missing element
    const emptySeqObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [] // no children
    );
    const errorsMissing = [];
    assert.strictEqual(node_forge.asn1.validate(emptySeqObj, seqSchema, null, errorsMissing), false);
    assert.ok(errorsMissing.length > 0);
    assert.ok(errorsMissing[0].includes('Missing required element'));

    // 5. Capture functionality – ensure captured value is stored correctly
    const capture = {};
    const captureSchema = {
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.INTEGER,
      constructed: false,
      name: 'intCap',
      capture: 'capturedInt'
    };
    assert.strictEqual(node_forge.asn1.validate(intObj, captureSchema, capture, null), true);
    assert.deepStrictEqual(capture.capturedInt, intObj.value);

    done();
  });
});