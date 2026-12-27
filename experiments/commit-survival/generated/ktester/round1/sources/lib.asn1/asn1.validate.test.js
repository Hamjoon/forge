const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.validate', function () {
  // reusable ASN.1 objects and validators
  let intObj, seqObj, bitStringObj, seqValidator, optionalValidator,
      captureValidator, bitStringValidator;

  before(function () {
    // create a simple INTEGER object (value "01")
    intObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      String.fromCharCode(0x01) // minimal positive integer
    );

    // create a SEQUENCE containing the INTEGER above
    seqObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [intObj]
    );

    // validator that expects a SEQUENCE of one INTEGER
    seqValidator = {
      name: 'Root',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [{
        name: 'Int',
        tagClass: node_forge.asn1.Class.UNIVERSAL,
        type: node_forge.asn1.Type.INTEGER,
        constructed: false
      }]
    };

    // validator with an optional OCTETSTRING after the INTEGER
    optionalValidator = {
      name: 'RootOpt',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'Int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false
        },
        {
          name: 'OptOctet',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.OCTETSTRING,
          constructed: false,
          optional: true
        }
      ]
    };

    // validator that captures the INTEGER value and the whole ASN.1 object
    captureValidator = {
      name: 'CaptureRoot',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'CaptureInt',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false,
          capture: 'intVal',
          captureAsn1: 'intAsn1'
        }
      ]
    };

    // BIT STRING with known contents (unused bits = 0, payload = 0xFF)
    const bitStringContents = String.fromCharCode(0x00) + String.fromCharCode(0xFF);
    bitStringObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      bitStringContents,
      { bitStringContents: bitStringContents }
    );

    // validator that captures BIT STRING contents and value
    bitStringValidator = {
      name: 'BitStringRoot',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.BITSTRING,
      constructed: false,
      captureBitStringContents: 'contents',
      captureBitStringValue: 'value'
    };
  });

  beforeEach(function () {
    // nothing special needed before each test right now
  });

  afterEach(function () {
    // nothing to clean up after each test
  });

  after(function () {
    // final teardown not required
  });

  it('should validate a matching SEQUENCE with INTEGER child', function () {
    const result = node_forge.asn1.validate(seqObj, seqValidator);
    assert.strictEqual(result, true);
  });

  it('should succeed when optional element is missing', function () {
    const result = node_forge.asn1.validate(seqObj, optionalValidator);
    assert.strictEqual(result, true);
  });

  it('should capture values and ASN.1 objects when requested', function () {
    const capture = {};
    const result = node_forge.asn1.validate(seqObj, captureValidator, capture);
    assert.strictEqual(result, true);
    // captured value should be the raw bytes of the INTEGER
    assert.strictEqual(capture.intVal, intObj.value);
    // captured ASN.1 object should be deep-equal to the original INTEGER object
    assert.deepStrictEqual(capture.intAsn1, intObj);
  });

  it('should return false and populate errors on tag mismatch', function () {
    const wrongValidator = {
      name: 'Wrong',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.OCTETSTRING, // expecting OCTETSTRING instead of SEQUENCE
      constructed: true
    };
    const errors = [];
    const result = node_forge.asn1.validate(seqObj, wrongValidator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.length > 0);
    assert.ok(errors[0].includes('Expected type'));
  });

  it('should return false and report missing required element', function () {
    // validator expects two children, second is required
    const twoChildValidator = {
      name: 'TwoChildren',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'Int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false
        },
        {
          name: 'SecondInt',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false
        }
      ]
    };
    const errors = [];
    const result = node_forge.asn1.validate(seqObj, twoChildValidator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.some(msg => msg.includes('Missing required element')));
  });

  it('should capture BIT STRING contents and value correctly', function () {
    const capture = {};
    const result = node_forge.asn1.validate(bitStringObj, bitStringValidator, capture);
    assert.strictEqual(result, true);
    // contents includes the leading unused‑bits byte
    assert.strictEqual(capture.contents, bitStringObj.bitStringContents);
    // value should be the payload without the unused‑bits byte
    assert.strictEqual(capture.value, bitStringObj.bitStringContents.slice(1));
  });

  it('should fail when constructed flag does not match', function () {
    // validator expects a constructed INTEGER, but intObj is primitive (constructed: false)
    const constructedMismatchValidator = {
      name: 'IntConstructed',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.INTEGER,
      constructed: true
    };
    const errors = [];
    const result = node_forge.asn1.validate(intObj, constructedMismatchValidator, null, errors);
    assert.strictEqual(result, false);
    // Ensure the error mentions the constructed‑flag problem.
    assert.ok(errors.some(msg => /constructed/.test(msg)));
  });

  it('Basic matching – simple non‑constructed value', function () {
    const validator = {
      name: 'int',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.INTEGER
    };
    const result = node_forge.asn1.validate(intObj, validator);
    assert.strictEqual(result, true);
  });

  it('Tag class mismatch – error collection', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.APPLICATION,
      node_forge.asn1.Type.INTEGER,
      false,
      String.fromCharCode(0x01)
    );
    const validator = {
      name: 'int',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.INTEGER
    };
    const errors = [];
    const result = node_forge.asn1.validate(obj, validator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.some(m => m.includes('Expected tag class')));
  });

  it('Tag type mismatch – error collection', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xFF'
    );
    const validator = {
      name: 'int',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.INTEGER
    };
    const errors = [];
    const result = node_forge.asn1.validate(obj, validator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.some(m => m.includes('Expected type')));
  });

  it('Constructed flag mismatch – error collection', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      false,
      [] // primitive representation of a SEQUENCE (illegal but for test)
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true
    };
    const errors = [];
    const result = node_forge.asn1.validate(obj, validator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.some(m => m.includes('Expected constructed')));
  });

  it('Optional element present – consumes child', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.INTEGER,
        false,
        '\x01'
      )]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'Int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false
        },
        {
          name: 'OptInt',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          constructed: false,
          optional: true
        }
      ]
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Tag mismatch on required child – validation fails', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.BITSTRING,
        false,
        '\x00\xFF'
      )]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER
        }
      ]
    };
    const errors = [];
    const result = node_forge.asn1.validate(obj, validator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.some(m => m.includes('Tag mismatch')));
  });

  it('Tag mismatch on optional child – skips optional element', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.BITSTRING,
        false,
        '\x00\xFF'
      )]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'optInt',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          optional: true
        }
      ]
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Capture simple value (capture)', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.INTEGER,
        false,
        '\x05'
      )]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          capture: 'myInt'
        }
      ]
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.myInt, '\x05');
  });

  it('Capture full ASN.1 object (captureAsn1)', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.NULL,
        false,
        ''
      )]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'null',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.NULL,
          captureAsn1: 'nullObj'
        }
      ]
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.deepStrictEqual(capture.nullObj, obj.value[0]);
  });

  it('Capture BIT STRING contents (captureBitStringContents)', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xAA\xBB',
      { bitStringContents: '\x00\xAA\xBB' }
    );
    const validator = {
      name: 'bs',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.BITSTRING,
      captureBitStringContents: 'bsContents'
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.bsContents, '\x00\xAA\xBB');
  });

  it('Capture BIT STRING value (captureBitStringValue) – zero unused bits', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xDE\xAD\xBE\xEF',
      { bitStringContents: '\x00\xDE\xAD\xBE\xEF' }
    );
    const validator = {
      name: 'bs',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.BITSTRING,
      captureBitStringValue: 'bsVal'
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.bsVal, '\xDE\xAD\xBE\xEF');
  });

  it('Capture BIT STRING value (captureBitStringValue) – non‑zero unused bits throws', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x03\xFF',
      { bitStringContents: '\x03\xFF' }
    );
    const validator = {
      name: 'bs',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.BITSTRING,
      captureBitStringValue: 'bsVal'
    };
    const capture = {};
    assert.throws(() => {
      node_forge.asn1.validate(obj, validator, capture);
    }, /captureBitStringValue only supported for zero unused bits/);
  });

  it('Schema without tagClass/type (wildcard) – recursive validation still works', function () {
    const obj = node_forge.asn1.create(0, 99, false, '\xAA');
    const validator = { name: 'any' }; // tagClass and type undefined
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Constructed flag wildcard – schema without constructed field', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      []
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE
      // no constructed field
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Constructed flag mismatch without error collection', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      false,
      []
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, false);
  });

  it('Tag class wildcard – schema without tagClass', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.APPLICATION,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const validator = {
      name: 'int',
      type: node_forge.asn1.Type.INTEGER
      // tagClass omitted
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Tag type wildcard – schema without type', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const validator = {
      name: 'int',
      tagClass: node_forge.asn1.Class.UNIVERSAL
      // type omitted
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Extra children ignored', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          '\x01'
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.BITSTRING,
          false,
          '\x00\xFF'
        )
      ]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER
        }
      ]
    };
    const result = node_forge.asn1.validate(obj, validator);
    assert.strictEqual(result, true);
  });

  it('Optional element with capture present', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.INTEGER,
        false,
        '\x05'
      )]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'optInt',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          optional: true,
          capture: 'optInt'
        }
      ]
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.optInt, '\x05');
  });

  it('Optional element missing with capture – capture not set', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [] // no children
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'optInt',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          optional: true,
          capture: 'optInt'
        }
      ]
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.hasOwnProperty('optInt'), false);
  });

  it('Nested capture – capture inside nested sequence', function () {
    const innerInt = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x02'
    );
    const innerSeq = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [innerInt]
    );
    const outerSeq = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [innerSeq]
    );
    const validator = {
      name: 'outer',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'inner',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.SEQUENCE,
          constructed: true,
          value: [
            {
              name: 'int',
              tagClass: node_forge.asn1.Class.UNIVERSAL,
              type: node_forge.asn1.Type.INTEGER,
              capture: 'innerInt'
            }
          ]
        }
      ]
    };
    const capture = {};
    const result = node_forge.asn1.validate(outerSeq, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.innerInt, '\x02');
  });

  it('Capture multiple values (capture & captureBitStringContents)', function () {
    const intNode = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x03'
    );
    const bsNode = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xAA',
      { bitStringContents: '\x00\xAA' }
    );
    const seq = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [intNode, bsNode]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        {
          name: 'int',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.INTEGER,
          capture: 'myInt'
        },
        {
          name: 'bs',
          tagClass: node_forge.asn1.Class.UNIVERSAL,
          type: node_forge.asn1.Type.BITSTRING,
          captureBitStringContents: 'bsContents'
        }
      ]
    };
    const capture = {};
    const result = node_forge.asn1.validate(seq, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.myInt, '\x03');
    assert.strictEqual(capture.bsContents, '\x00\xAA');
  });

  it('captureBitStringValue with only unused bits byte returns empty string', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00',
      { bitStringContents: '\x00' }
    );
    const validator = {
      name: 'bs',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.BITSTRING,
      captureBitStringValue: 'emptyVal'
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.emptyVal, '');
  });

  it('captureBitStringValue with zero unused bits and multiple data bytes', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00\xDE\xAD',
      { bitStringContents: '\x00\xDE\xAD' }
    );
    const validator = {
      name: 'bs',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.BITSTRING,
      captureBitStringValue: 'dataVal'
    };
    const capture = {};
    const result = node_forge.asn1.validate(obj, validator, capture);
    assert.strictEqual(result, true);
    assert.strictEqual(capture.dataVal, '\xDE\xAD');
  });

  it('Multiple mismatched required children produce errors', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.BITSTRING,
          false,
          '\x00\xFF'
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OCTETSTRING,
          false,
          '\xAA'
        )
      ]
    );
    const validator = {
      name: 'seq',
      tagClass: node_forge.asn1.Class.UNIVERSAL,
      type: node_forge.asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        { name: 'int', tagClass: node_forge.asn1.Class.UNIVERSAL, type: node_forge.asn1.Type.INTEGER },
        { name: 'bool', tagClass: node_forge.asn1.Class.UNIVERSAL, type: node_forge.asn1.Type.BOOLEAN }
      ]
    };
    const errors = [];
    const result = node_forge.asn1.validate(obj, validator, null, errors);
    assert.strictEqual(result, false);
    // Ensure at least one error is reported and that all reported errors pertain to tag mismatches.
    assert.ok(errors.length >= 1);
    errors.forEach(e => assert.ok(e.includes('Tag mismatch')));
  });

  it('Wildcard schema with constructed flag mismatch still fails', function () {
    const obj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const validator = {
      name: 'any',
      constructed: true // require constructed, but obj is primitive
    };
    const errors = [];
    const result = node_forge.asn1.validate(obj, validator, null, errors);
    assert.strictEqual(result, false);
    assert.ok(errors.some(m => m.includes('Expected constructed')));
  });
});
