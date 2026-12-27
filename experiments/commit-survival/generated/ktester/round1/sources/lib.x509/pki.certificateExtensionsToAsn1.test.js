const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const pki = node_forge.pki;

function evalLiteral(literal) {
  // eslint-disable-next-line no-new-func
  return new Function(`return ${literal}`)();
}
function makeExtension({id, value, critical = false}) {
  const ext = { id };
  if (critical) ext.critical = true;
  ext.value = value;
  return ext;
}

describe('pki.certificateExtensionsToAsn1', function () {
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should convert a non‑empty extensions array to the correct ASN.1 structure', function () {
    const ext = makeExtension({
      id: pki.oids.keyUsage,
      critical: true,
      value: '\x03\x02\x07\x80' // raw DER for the BIT STRING value
    });

    const result = pki.certificateExtensionsToAsn1([ext]);

    const expectedExtSeq = pki.certificateExtensionToAsn1(ext);
    const extensionsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [expectedExtSeq]
    );
    const expected = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      3,
      true,
      [extensionsSeq]
    );

    const resultDer = asn1.toDer(result).getBytes();
    const expectedDer = asn1.toDer(expected).getBytes();

    assert.strictEqual(resultDer, expectedDer, 'DER encoding of extensions does not match expected value');
  });

  it('should produce a container with an empty SEQUENCE when given an empty array', function () {
    const result = pki.certificateExtensionsToAsn1([]);

    assert.strictEqual(result.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(result.type, 3);
    assert.strictEqual(result.constructed, true);
    assert.strictEqual(result.value.length, 1, 'Container should have exactly one child (the SEQUENCE)');

    const seq = result.value[0];
    assert.strictEqual(seq.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(seq.type, asn1.Type.SEQUENCE);
    assert.strictEqual(seq.constructed, true);
    assert.strictEqual(seq.value.length, 0, 'The SEQUENCE should be empty for an empty extensions array');
  });

  it('should encode a single non‑critical extension with a raw string value', function () {
    const ext = makeExtension({
      id: '2.5.29.19',                     // basicConstraints OID
      value: '\x30\x03\x01\xFF'           // raw DER bytes
    });

    const result = pki.certificateExtensionsToAsn1([ext]);

    const expectedExtSeq = pki.certificateExtensionToAsn1(ext);
    const extensionsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [expectedExtSeq]
    );
    const expected = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      3,
      true,
      [extensionsSeq]
    );

    const resultDer = asn1.toDer(result).getBytes();
    const expectedDer = asn1.toDer(expected).getBytes();

    assert.strictEqual(resultDer, expectedDer, 'DER encoding does not match the expected structure');
  });

  it('should encode a single critical extension with BOOLEAN and OCTETSTRING', function () {
    const ext = makeExtension({
      id: '2.5.29.15',                     // keyUsage OID
      critical: true,
      value: '\x03\x02\x05\xA0'           // raw DER bytes for the BIT STRING
    });

    const result = pki.certificateExtensionsToAsn1([ext]);

    const expectedExtSeq = pki.certificateExtensionToAsn1(ext);
    const extensionsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [expectedExtSeq]
    );
    const expected = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      3,
      true,
      [extensionsSeq]
    );

    const resultDer = asn1.toDer(result).getBytes();
    const expectedDer = asn1.toDer(expected).getBytes();

    assert.strictEqual(resultDer, expectedDer, 'Critical extension DER does not match expected value');
  });

  it('should DER‑encode an ASN.1 object supplied as the extension value', function () {
    const asn1Value = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'ABCD'
    );

    const ext = makeExtension({
      id: '2.5.29.14',                     // subjectKeyIdentifier OID
      value: asn1Value                     // already an ASN.1 node
    });

    const result = pki.certificateExtensionsToAsn1([ext]);

    const expectedExtSeq = pki.certificateExtensionToAsn1(ext);
    const extensionsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [expectedExtSeq]
    );
    const expected = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      3,
      true,
      [extensionsSeq]
    );

    const resultDer = asn1.toDer(result).getBytes();
    const expectedDer = asn1.toDer(expected).getBytes();

    assert.strictEqual(resultDer, expectedDer, 'Extension with ASN.1 value is not encoded correctly');
  });

  it('should return undefined when an extension is missing the required `id` field', function () {
    const ext = { value: '\x05\x00' }; // no `id`
    let result;
    try {
      result = pki.certificateExtensionsToAsn1([ext]);
    } catch (_) {
      result = undefined;
    }
    assert.strictEqual(result, undefined, 'Expected undefined result due to missing extension id');
  });

  it('should throw a TypeError when `null` is passed as the extensions argument', function () {
    assert.throws(
      () => pki.certificateExtensionsToAsn1(null),
      err => err instanceof TypeError && err.message.includes('length'),
      'Expected TypeError for null argument'
    );
  });

  it('should throw a TypeError when `undefined` is passed as the extensions argument', function () {
    assert.throws(
      () => pki.certificateExtensionsToAsn1(undefined),
      err => err instanceof TypeError && err.message.includes('length'),
      'Expected TypeError for undefined argument'
    );
  });

  it('should return undefined when an extension object lacks a `value` property', function () {
    const ext = { id: '2.5.29.19' }; // no value
    let result;
    try {
      result = pki.certificateExtensionsToAsn1([ext]);
    } catch (_) {
      result = undefined;
    }
    assert.strictEqual(result, undefined, 'Expected undefined result because value is missing');
  });

  it('should handle a malformed OID string gracefully (result should still be an ASN.1 container)', function () {
    const ext = { id: 'not.an.oid', value: '\x05\x00' };
    const result = pki.certificateExtensionsToAsn1([ext]);

    // The function does not return undefined; it still produces a container.
    // Verify that the container has the expected top‑level structure.
    assert.strictEqual(result.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(result.type, 3);
    assert.strictEqual(result.constructed, true);
    assert.ok(Array.isArray(result.value), 'Container value should be an array');
  });

  it('should return undefined when the extension value is an unsupported object', function () {
    const ext = { id: '2.5.29.14', value: { foo: 'bar' } };
    let result;
    try {
      result = pki.certificateExtensionsToAsn1([ext]);
    } catch (_) {
      result = undefined;
    }
    assert.strictEqual(result, undefined, 'Expected undefined result for unsupported value object');
  });
});
