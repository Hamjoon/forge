const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const util = node_forge.util;

function buildAsn1(desc) {
  const tagClass = desc.tagClass;
  const type = desc.type;
  const constructed = !!desc.constructed;

  let value;
  let options;

  if (constructed) {
    // Recursively build child objects.
    value = (desc.value || []).map(child => buildAsn1(child));
  } else {
    // Primitive value – convert hex string to a binary string.
    value = util.hexToBytes(desc.value || '');
  }

  if (desc.bitStringContents) {
    options = { bitStringContents: util.hexToBytes(desc.bitStringContents) };
  }

  return asn1.create(tagClass, type, constructed, value, options);
}

describe('asn1.validate', function () {
  // objects that will be reused in several tests
  let intObj, bitStringObj, seqObj, schema, capture, errors;

  before(function () {
    // nothing global to set up
  });

  beforeEach(function () {
    // simple INTEGER value (0x01)
    intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      String.fromCharCode(0x01)
    );

    // BIT STRING with zero unused bits and a single data byte 0xFF
    // we also provide the raw contents via the options argument so that
    // captureBitStringContents works.
    const bitStringContents = String.fromCharCode(0x00) + String.fromCharCode(0xFF);
    bitStringObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      bitStringContents,
      { bitStringContents: bitStringContents }
    );

    // SEQUENCE containing the integer and the bit string
    seqObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [intObj, bitStringObj]
    );

    // validator schema that matches the above structure and captures values
    schema = {
      name: 'seq',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'int',
          tagClass: asn1.Class.UNIVERSAL,
          type: asn1.Type.INTEGER,
          constructed: false,
          capture: 'intVal'
        },
        {
          name: 'bits',
          tagClass: asn1.Class.UNIVERSAL,
          type: asn1.Type.BITSTRING,
          constructed: false,
          captureBitStringContents: 'bitsRaw',
          captureBitStringValue: 'bitsVal'
        }
      ]
    };

    capture = {};
    errors = [];
  });

  afterEach(function () {
    // clear references
    intObj = bitStringObj = seqObj = schema = capture = errors = null;
  });

  after(function () {
    // nothing to clean up
  });

  it('should validate a matching structure and capture values', function () {
    const ok = asn1.validate(seqObj, schema, capture, errors);
    assert.strictEqual(ok, true, 'validation should succeed');
    // captured integer raw value (as a string of bytes)
    assert.strictEqual(capture.intVal, String.fromCharCode(0x01));
    // captured raw BIT STRING contents (including the unused‑bits byte)
    assert.strictEqual(capture.bitsRaw, String.fromCharCode(0x00) + String.fromCharCode(0xFF));
    // captured BIT STRING value without the unused‑bits byte (should be 0xFF)
    assert.strictEqual(capture.bitsVal, String.fromCharCode(0xFF));
    // no errors should have been recorded
    assert.deepStrictEqual(errors, []);
  });

  it('should succeed when optional schema elements are missing', function () {
    // add an optional OCTETSTRING after the BIT STRING
    schema.value.push({
      name: 'optOctet',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.OCTETSTRING,
      constructed: false,
      optional: true,
      capture: 'optVal'
    });

    const ok = asn1.validate(seqObj, schema, capture, errors);
    assert.strictEqual(ok, true, 'validation should succeed despite missing optional element');
    // optional capture should be undefined
    assert.strictEqual(capture.optVal, undefined);
    assert.deepStrictEqual(errors, []);
  });

  it('should fail and report errors when a required tag mismatches', function () {
    // deliberately change the expected type of the integer to OCTETSTRING
    schema.value[0].type = asn1.Type.OCTETSTRING;

    const ok = asn1.validate(seqObj, schema, capture, errors);
    assert.strictEqual(ok, false, 'validation should fail due to tag mismatch');
    // errors array should contain a message about the mismatch
    assert.ok(
      errors.some(msg => msg.includes('Tag mismatch')),
      'error messages should include a tag mismatch description'
    );
  });

  it('should throw when captureBitStringValue is requested on a non‑zero unused‑bits field', function () {
    // create a BIT STRING with 1 unused bit (first byte = 0x01)
    const badBitStringContents = String.fromCharCode(0x01) + String.fromCharCode(0xAA);
    const badBitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      badBitStringContents,
      { bitStringContents: badBitStringContents }
    );
    const badSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [intObj, badBitString]
    );

    // reuse the same schema (it requests captureBitStringValue)
    assert.throws(
      () => asn1.validate(badSeq, schema, capture, errors),
      /captureBitStringValue only supported for zero unused bits/,
      'expected an error due to non‑zero unused bits'
    );
  });
});
