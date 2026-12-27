const assert = require('assert');
const node_forge = require('node-forge');

// Preserve originals that we may temporarily override in tests
const originalDerToOid = node_forge.asn1.derToOid;
const OriginalBuffer = global.Buffer;

// Ed25519 OID as defined by RFC 8410
const ED25519_OID = '1.3.101.112';

describe('ed25519.publicKeyFromAsn1', function () {
  // Helper to build a SubjectPublicKeyInfo ASN.1 structure
  function buildSpki(publicKeyBytes, oid) {
    // BIT STRING: first byte = number of unused bits (0), then the key bytes as binary string
    const bitStringContent = String.fromCharCode(0) + publicKeyBytes.toString('binary');

    return node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // AlgorithmIdentifier
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              oid || ED25519_OID
            )
            // No parameters for Ed25519 (RFC 8410)
          ]
        ),
        // subjectPublicKey BIT STRING
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.BITSTRING,
          false,
          bitStringContent
        )
      ]
    );
  }

  before(function () {
    // No global setup required
  });

  after(function () {
    // Restore any globals we may have tampered with
    node_forge.asn1.derToOid = originalDerToOid;
    global.Buffer = OriginalBuffer;
  });

  it('should correctly extract a valid 32‑byte Ed25519 public key', function () {
    const pubKey = Buffer.alloc(32, 0x01);
    const spki = buildSpki(pubKey);

    const result = node_forge.ed25519.publicKeyFromAsn1(spki);
    const resultBuf = Buffer.isBuffer(result) ? result : Buffer.from(result);
    assert.deepStrictEqual(resultBuf, pubKey);
  });

  it('should throw an error when the OID is not Ed25519', function () {
    const pubKey = Buffer.alloc(32, 0x02);
    const wrongOid = node_forge.oids['rsaEncryption'] || '1.2.840.113549.1.1.1';
    const spki = buildSpki(pubKey, wrongOid);

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(spki);
    }, /Invalid OID/);
  });

  it('should throw an error when the public key length is not 32 bytes', function () {
    const shortKey = Buffer.alloc(31, 0x03);
    const spki = buildSpki(shortKey);

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(spki);
    }, /Key length is invalid/);
  });

  it('should throw an error for malformed ASN.1 (missing BIT STRING)', function () {
    const malformedSpki = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              ED25519_OID
            )
          ]
        )
        // No BIT STRING follows
      ]
    );

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(malformedSpki);
    }, /Invalid Key/);
  });

  it('should throw "Invalid Key." when ASN.1 validation fails', function () {
    const dummyObj = { dummy: true };
    const validationErrors = ['error1', 'error2'];

    node_forge.asn1.validate = function (obj, validator, capture, errors) {
      errors.push(...validationErrors);
      return false;
    };

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    }, err => {
      assert.strictEqual(err.message, 'Invalid Key.');
      assert.deepStrictEqual(err.errors, validationErrors);
      return true;
    });
  });

  it('should throw an error when OID is not Ed25519', function () {
    const dummyObj = { dummy: true };
    const wrongOid = '1.2.3.4';

    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = wrongOid;
      capture.ed25519PublicKey = Buffer.alloc(32, 0x01);
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    }, /Invalid OID/);
  });

  it('should correctly extract a valid 32‑byte Ed25519 public key (Buffer)', function () {
    const dummyObj = { dummy: true };
    const expected = Buffer.alloc(32, 0x03);

    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = ED25519_OID;
      capture.ed25519PublicKey = expected;
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    const result = node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    assert.ok(Buffer.isBuffer(result), 'Result should be a Buffer');
    assert.deepStrictEqual(Buffer.from(result), expected);
  });

  it('should return Uint8Array when Buffer is undefined', function () {
    const dummyObj = { dummy: true };
    const expectedBytes = new Uint8Array([...Array(32).keys()]);

    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = ED25519_OID;
      capture.ed25519PublicKey = expectedBytes;
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    // Simulate an environment without Buffer
    delete global.Buffer;
    try {
      const result = node_forge.ed25519.publicKeyFromAsn1(dummyObj);
      assert.ok(result instanceof Uint8Array, 'Result should be Uint8Array');
      assert.deepStrictEqual(new Uint8Array(result), expectedBytes);
    } finally {
      // Restore Buffer for the rest of the suite
      global.Buffer = OriginalBuffer;
    }
  });

  it('must not mutate the input ASN.1 object', function () {
    const original = {
      type: 'SEQ',
      value: [
        { type: 'OID', value: ED25519_OID },
        { type: 'BITSTRING', value: '...' }
      ]
    };
    const clone = JSON.parse(JSON.stringify(original));

    node_forge.asn1.validate = function (obj, _, capture, __) {
      capture.publicKeyOid = ED25519_OID;
      capture.ed25519PublicKey = Buffer.alloc(32, 0x04);
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    node_forge.ed25519.publicKeyFromAsn1(original);
    assert.deepStrictEqual(original, clone, 'Input object was mutated');
  });

  it('should accept a Uint8Array captured as public key bytes', function () {
    const dummyObj = { dummy: true };
    const expected = new Uint8Array([...Array(32).keys()]);

    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = ED25519_OID;
      capture.ed25519PublicKey = expected;
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    const result = node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    assert.deepStrictEqual(Buffer.from(result), Buffer.from(expected));
  });

  it('must preserve high‑bit values when the captured key is a binary string', function () {
    const dummyObj = { dummy: true };
    const highBytes = Buffer.from(Array.from({ length: 32 }, (_, i) => 0x80 + i));
    const binaryString = highBytes.toString('binary');

    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = ED25519_OID;
      capture.ed25519PublicKey = binaryString;
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    const result = node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    assert.deepStrictEqual(Buffer.from(result), highBytes);
  });

  it('should propagate the error thrown by derToOid when OID is missing', function () {
    const dummyObj = { dummy: true };
    node_forge.asn1.validate = function (_, __, capture, ___) {
      // Intentionally do NOT set capture.publicKeyOid
      capture.ed25519PublicKey = Buffer.alloc(32, 0x05);
      return true;
    };
    // Restore the real derToOid (which will throw on undefined)
    node_forge.asn1.derToOid = originalDerToOid;

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    }, /undefined/);
  });

  it('should throw a TypeError when captured public key bytes are undefined', function () {
    const dummyObj = { dummy: true };
    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = ED25519_OID;
      // Do NOT set capture.ed25519PublicKey
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    }, /Cannot read properties of undefined/);
  });

  it('should throw a TypeError for unsupported public key bytes type', function () {
    const dummyObj = { dummy: true };
    node_forge.asn1.validate = function (_, __, capture, ___) {
      capture.publicKeyOid = ED25519_OID;
      capture.ed25519PublicKey = 12345; // invalid type
      return true;
    };
    node_forge.asn1.derToOid = oid => oid;

    assert.throws(() => {
      node_forge.ed25519.publicKeyFromAsn1(dummyObj);
    }, /Key length is invalid/);
  });

  it('should correctly extract a valid 32‑byte Ed25519 public key from a real SPKI', function () {
    const pubKey = Buffer.alloc(32, 0x01);
    const spki = buildSpki(pubKey);

    const result = node_forge.ed25519.publicKeyFromAsn1(spki);
    const resultBuf = Buffer.isBuffer(result) ? result : Buffer.from(result);
    assert.deepStrictEqual(resultBuf, pubKey);
  });
});
