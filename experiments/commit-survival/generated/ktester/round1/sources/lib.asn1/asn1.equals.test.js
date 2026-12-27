const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;

describe('asn1.equals', function () {
  // No special global setup is required for these tests.
  before(function () {
    // placeholder for potential future setup
  });

  beforeEach(function () {
    // placeholder for per‑test setup
  });

  afterEach(function () {
    // placeholder for per‑test cleanup
  });

  after(function () {
    // placeholder for global teardown
  });

  it('should return true for two identical primitive ASN.1 objects', function () {
    const obj1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01' // value "1" encoded as a single byte string
    );
    const obj2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );

    assert.strictEqual(node_forge.asn1.equals(obj1, obj2), true);
  });

  it('should return false when primitive objects differ in type', function () {
    const intObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const boolObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BOOLEAN,
      false,
      '\xFF'
    );

    assert.strictEqual(node_forge.asn1.equals(intObj, boolObj), false);
  });

  it('should return false when primitive objects differ in value', function () {
    const obj1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const obj2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x02'
    );

    assert.strictEqual(node_forge.asn1.equals(obj1, obj2), false);
  });

  it('should correctly compare arrays of ASN.1 objects', function () {
    const child1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const child2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x02'
    );

    const seq1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [child1, child2]
    );
    const seq2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [child1, child2]
    );

    assert.strictEqual(node_forge.asn1.equals(seq1, seq2), true);
  });

  it('should return false for arrays of different lengths', function () {
    const child = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );

    const seq1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [child]
    );
    const seq2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [child, child]
    );

    assert.strictEqual(node_forge.asn1.equals(seq1, seq2), false);
  });

  it('should treat a non‑array and an array as unequal', function () {
    const primitive = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const arrayWrapper = [primitive];

    assert.strictEqual(node_forge.asn1.equals(primitive, arrayWrapper), false);
    assert.strictEqual(node_forge.asn1.equals(arrayWrapper, primitive), false);
  });

  it('should compare strings correctly', function () {
    assert.strictEqual(node_forge.asn1.equals('foo', 'foo'), true);
    assert.strictEqual(node_forge.asn1.equals('foo', 'bar'), false);
  });

  it('should compare bitStringContents when option is enabled', function () {
    const bs1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00', // dummy value (unused‑bits byte + no data)
      { bitStringContents: '\x00\xAA' }
    );
    const bs2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00',
      { bitStringContents: '\x00\xAA' }
    );
    const bs3 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00',
      { bitStringContents: '\x00\xBB' }
    );

    // default: bitStringContents ignored
    assert.strictEqual(node_forge.asn1.equals(bs1, bs3), true);

    // with option: must match bitStringContents
    assert.strictEqual(
      node_forge.asn1.equals(bs1, bs2, { includeBitStringContents: true }),
      true
    );
    assert.strictEqual(
      node_forge.asn1.equals(bs1, bs3, { includeBitStringContents: true }),
      false
    );
  });

  it('should return false when one object lacks bitStringContents and option is set', function () {
    const withBS = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00',
      { bitStringContents: '\x00\xAA' }
    );
    const withoutBS = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '\x00'
    );

    assert.strictEqual(
      node_forge.asn1.equals(withBS, withoutBS, { includeBitStringContents: true }),
      false
    );
  });
});
