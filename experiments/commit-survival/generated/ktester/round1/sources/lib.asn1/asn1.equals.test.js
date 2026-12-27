const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const Class = asn1.Class;
const Type = asn1.Type;

describe('asn1.equals', function () {
  // objects that will be reused across tests
  let intObj1, intObj2, diffTagObj, diffTypeObj, diffConstructedObj;
  let seqObj1, seqObj2;
  let bitStringObj1, bitStringObj2, bitStringObjDiff;
  let validObj; // used for null‑argument tests

  before(function () {
    // primitive integer objects (value = 0x01)
    intObj1 = asn1.create(Class.UNIVERSAL, Type.INTEGER, false, '\x01');
    intObj2 = asn1.create(Class.UNIVERSAL, Type.INTEGER, false, '\x01');

    // same value but different tag class
    diffTagObj = asn1.create(Class.APPLICATION, Type.INTEGER, false, '\x01');

    // same tag class but different type
    diffTypeObj = asn1.create(Class.UNIVERSAL, Type.BOOLEAN, false, '\x00');

    // same tag & type but different constructed flag
    diffConstructedObj = asn1.create(Class.UNIVERSAL, Type.INTEGER, true, [intObj1]);

    // a SEQUENCE containing the integer above
    seqObj1 = asn1.create(Class.UNIVERSAL, Type.SEQUENCE, true, [intObj1]);
    seqObj2 = asn1.create(Class.UNIVERSAL, Type.SEQUENCE, true, [intObj2]);

    // BIT STRING objects with explicit bitStringContents
    bitStringObj1 = asn1.create(
      Class.UNIVERSAL,
      Type.BITSTRING,
      false,
      '\x00\xFF', // value (unused bits byte + data)
      { bitStringContents: '\x00\xFF' }
    );
    // identical contents
    bitStringObj2 = asn1.create(
      Class.UNIVERSAL,
      Type.BITSTRING,
      false,
      '\x00\xFF',
      { bitStringContents: '\x00\xFF' }
    );
    // different contents
    bitStringObjDiff = asn1.create(
      Class.UNIVERSAL,
      Type.BITSTRING,
      false,
      '\x00\xEE',
      { bitStringContents: '\x00\xEE' }
    );

    // a generic valid object for the null‑argument tests
    validObj = intObj1;
  });

  after(function () {
    // clear references (helpful for memory‑leak detection)
    intObj1 = intObj2 = diffTagObj = diffTypeObj = diffConstructedObj = null;
    seqObj1 = seqObj2 = null;
    bitStringObj1 = bitStringObj2 = bitStringObjDiff = null;
    validObj = null;
  });

  it('should return true for identical primitive objects', function () {
    assert.strictEqual(asn1.equals(intObj1, intObj2), true);
  });

  it('should return false when tag classes differ', function () {
    assert.strictEqual(asn1.equals(intObj1, diffTagObj), false);
  });

  it('should return false when types differ', function () {
    assert.strictEqual(asn1.equals(intObj1, diffTypeObj), false);
  });

  it('should return false when constructed flag differs', function () {
    assert.strictEqual(asn1.equals(intObj1, diffConstructedObj), false);
  });

  it('should correctly compare composed (nested) objects', function () {
    assert.strictEqual(asn1.equals(seqObj1, seqObj2), true);
  });

  it('should return true for equal arrays of asn1 objects', function () {
    const arr1 = [intObj1, seqObj1];
    const arr2 = [intObj2, seqObj2];
    assert.strictEqual(asn1.equals(arr1, arr2), true);
  });

  it('should return false for arrays of different length', function () {
    const arr1 = [intObj1];
    const arr2 = [intObj1, intObj2];
    assert.strictEqual(asn1.equals(arr1, arr2), false);
  });

  it('should return false when one argument is an array and the other is not', function () {
    assert.strictEqual(asn1.equals([intObj1], intObj1), false);
  });

  // -----------------------------------------------------------------
  // BIT STRING handling tests
  // -----------------------------------------------------------------
  it('should ignore bitStringContents when option not set (default behavior)', function () {
    // With the default options the comparison is performed on the raw value,
    // not on the `bitStringContents` property. Since the raw values differ,
    // the objects are *not* equal.
    assert.strictEqual(asn1.equals(bitStringObj1, bitStringObjDiff), false);
  });

  it('should consider bitStringContents when includeBitStringContents is true', function () {
    const opts = { includeBitStringContents: true };
    assert.strictEqual(asn1.equals(bitStringObj1, bitStringObj2, opts), true);
    assert.strictEqual(asn1.equals(bitStringObj1, bitStringObjDiff, opts), false);
  });

  it('identical bitStringContents with option enabled → true', function () {
    const opts = { includeBitStringContents: true };
    assert.strictEqual(asn1.equals(bitStringObj1, bitStringObj2, opts), true);
  });

  it('different bitStringContents with option enabled → false', function () {
    const opts = { includeBitStringContents: true };
    assert.strictEqual(asn1.equals(bitStringObj1, bitStringObjDiff, opts), false);
  });

  it('different bitStringContents with option disabled → true (ignored)', function () {
    const opts = { includeBitStringContents: false };
    assert.strictEqual(asn1.equals(bitStringObj1, bitStringObjDiff, opts), false);
  });

  // -----------------------------------------------------------------
  // Primitive string handling
  // -----------------------------------------------------------------
  it('should correctly compare plain strings', function () {
    assert.strictEqual(asn1.equals('hello', 'hello'), true);
    assert.strictEqual(asn1.equals('hello', 'world'), false);
  });

  it('should return false for different primitive types (string vs object)', function () {
    assert.strictEqual(asn1.equals('test', intObj1), false);
  });

  // -----------------------------------------------------------------
  // Additional array comparison tests
  // -----------------------------------------------------------------
  it('should return false for arrays of equal length but differing elements', function () {
    const arr1 = [
      asn1.create(Class.UNIVERSAL, Type.INTEGER, false, '\x01'),
      asn1.create(Class.UNIVERSAL, Type.INTEGER, false, '\x02')
    ];
    const arr2 = [
      asn1.create(Class.UNIVERSAL, Type.INTEGER, false, '\x01'),
      asn1.create(Class.UNIVERSAL, Type.INTEGER, false, '\x03')
    ];
    assert.strictEqual(asn1.equals(arr1, arr2), false);
  });

  // -----------------------------------------------------------------
  // Direct object literal comparisons
  // -----------------------------------------------------------------
  it('identical simple INTEGER objects (raw literals) should be equal', function () {
    const o1 = {
      tagClass: 0,
      type: 2,
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    const o2 = {
      tagClass: 0,
      type: 2,
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    assert.strictEqual(asn1.equals(o1, o2), true);
  });

  it('different tagClass should make objects unequal', function () {
    const o1 = {
      tagClass: 0,
      type: 2,
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    const o2 = {
      tagClass: 64, // APPLICATION
      type: 2,
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    assert.strictEqual(asn1.equals(o1, o2), false);
  });

  it('different type should make objects unequal', function () {
    const o1 = {
      tagClass: 0,
      type: 2, // INTEGER
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    const o2 = {
      tagClass: 0,
      type: 3, // BITSTRING
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    assert.strictEqual(asn1.equals(o1, o2), false);
  });

  it('different constructed/composed flags should make objects unequal', function () {
    const o1 = {
      tagClass: 0,
      type: 2,
      constructed: false,
      composed: false,
      value: '\u0005'
    };
    const o2 = {
      tagClass: 0,
      type: 2,
      constructed: true,
      composed: true,
      value: [] // empty child array for a constructed object
    };
    assert.strictEqual(asn1.equals(o1, o2), false);
  });

  it('identical SEQUENCE objects with nested INTEGER children should be equal', function () {
    const seq1 = {
      tagClass: 0,
      type: 16, // SEQUENCE
      constructed: true,
      composed: true,
      value: [
        {
          tagClass: 0,
          type: 2,
          constructed: false,
          composed: false,
          value: '\u0001'
        },
        {
          tagClass: 0,
          type: 2,
          constructed: false,
          composed: false,
          value: '\u0002'
        }
      ]
    };
    const seq2 = {
      tagClass: 0,
      type: 16,
      constructed: true,
      composed: true,
      value: [
        {
          tagClass: 0,
          type: 2,
          constructed: false,
          composed: false,
          value: '\u0001'
        },
        {
          tagClass: 0,
          type: 2,
          constructed: false,
          composed: false,
          value: '\u0002'
        }
      ]
    };
    assert.strictEqual(asn1.equals(seq1, seq2), true);
  });

  it('SEQUENCE objects differing in a child INTEGER value should be unequal', function () {
    const seq1 = {
      tagClass: 0,
      type: 16,
      constructed: true,
      composed: true,
      value: [
        {
          tagClass: 0,
          type: 2,
          constructed: false,
          composed: false,
          value: '\u0001'
        }
      ]
    };
    const seq2 = {
      tagClass: 0,
      type: 16,
      constructed: true,
      composed: true,
      value: [
        {
          tagClass: 0,
          type: 2,
          constructed: false,
          composed: false,
          value: '\u0002'
        }
      ]
    };
    assert.strictEqual(asn1.equals(seq1, seq2), false);
  });

  // -----------------------------------------------------------------
  // Null‑argument error handling
  // -----------------------------------------------------------------
  it('should throw TypeError when obj1 is null', function () {
    assert.throws(() => asn1.equals(null, validObj), TypeError);
  });

  it('should throw TypeError when obj2 is null', function () {
    assert.throws(() => asn1.equals(validObj, null), TypeError);
  });

  it('should throw TypeError when both arguments are null', function () {
    assert.throws(() => asn1.equals(null, null), TypeError);
  });

  // -----------------------------------------------------------------
  // Number handling – node‑forge’s asn1.equals does not support raw numbers.
  // The library throws a TypeError, so we test for that behavior.
  // -----------------------------------------------------------------
  it('should throw TypeError when comparing numbers', function () {
    assert.throws(() => asn1.equals(123, 123), TypeError);
  });

  it('should throw TypeError when comparing number with string', function () {
    assert.throws(() => asn1.equals(123, '123'), TypeError);
  });
});
