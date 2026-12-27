const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to temporarily replace the ASN.1 validator used by
 * `ed25519.publicKeyFromAsn1`. The real implementation validates the
 * structure and fills a `capture` object. For a few tests we want to
 * inject our own captured values, so we monkey‑patch `asn1.validate`
 * for the duration of the test.
 *
 * @param {Object} fakeCapture - The object that should be copied into the
 *   `capture` argument of `asn1.validate`.
 * @returns {Function} A restore function that reinstates the original validator.
 */
function stubValidator(fakeCapture) {
  const originalValidate = node_forge.asn1.validate;
  node_forge.asn1.validate = function (obj, validator, capture, errors) {
    // Populate the capture object with the values supplied by the test.
    Object.assign(capture, fakeCapture);
    // Always report success – the tests that use the stub are interested
    // only in the behaviour after validation.
    return true;
  };
  // Return a function that restores the original implementation.
  return () => {
    node_forge.asn1.validate = originalValidate;
  };
}

// -------------------------------------------------------------------------
// Helper: build a SubjectPublicKeyInfo ASN.1 structure for a given public key
// -------------------------------------------------------------------------
function buildSubjectPublicKeyInfo(publicKeyBytes) {
  // OID for Ed25519 (1.3.101.112) – already defined in forge.oids
  const oidDer = node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes();

  // BIT STRING value: 0 unused bits byte + the raw public key bytes (binary string)
  const bitStringValue =
    String.fromCharCode(0) + Buffer.from(publicKeyBytes).toString('binary');

  return node_forge.asn1.create(
    node_forge.asn1.Class.UNIVERSAL,
    node_forge.asn1.Type.SEQUENCE,
    true,
    [
      // algorithm identifier (SEQUENCE { OID })
      node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.SEQUENCE,
        true,
        [
          node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.OID,
            false,
            oidDer
          )
          // No parameters for Ed25519 per RFC 8410
        ]
      ),
      // subjectPublicKey BIT STRING
      node_forge.asn1.create(
        node_forge.asn1.Class.UNIVERSAL,
        node_forge.asn1.Type.BITSTRING,
        false,
        bitStringValue
      )
    ]
  );
}

// -------------------------------------------------------------------------
// Lifecycle hooks
// -------------------------------------------------------------------------
describe('ed25519.publicKeyFromAsn1', function () {
  let keyPair; // will hold a freshly generated Ed25519 key pair

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // generate a fresh key pair for each test – deterministic enough for our checks
    keyPair = node_forge.ed25519.generateKeyPair();
  });

  afterEach(function () {
    // clean up reference
    keyPair = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('should correctly extract a valid Ed25519 public key from ASN.1', function () {
    const asn1 = buildSubjectPublicKeyInfo(keyPair.publicKey);
    const extracted = node_forge.ed25519.publicKeyFromAsn1(asn1);
    // `extracted` is a Buffer/Uint8Array – compare byte‑wise with the original
    assert.deepStrictEqual(
      Buffer.from(extracted),
      Buffer.from(keyPair.publicKey),
      'Extracted public key does not match the original'
    );
  });

  it('should reject a public key with an unexpected OID', function () {
    // Build a SubjectPublicKeyInfo using RSA OID (1.2.840.113549.1.1.1)
    const rsaOidDer = node_forge.asn1.oidToDer('1.2.840.113549.1.1.1').getBytes();
    const bitStringValue =
      String.fromCharCode(0) + Buffer.from(keyPair.publicKey).toString('binary');

    const badOidAsn1 = node_forge.asn1.create(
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
              rsaOidDer
            )
          ]
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.BITSTRING,
          false,
          bitStringValue
        )
      ]
    );

    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(badOidAsn1),
      err => /Invalid OID/.test(err.message),
      'Expected an error about an invalid OID'
    );
  });

  it('should reject a public key whose byte length is not 32', function () {
    // Truncate the public key to 31 bytes
    const shortKey = keyPair.publicKey.slice(0, 31);
    const asn1 = buildSubjectPublicKeyInfo(shortKey);

    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(asn1),
      err => /Key length is invalid/.test(err.message),
      'Expected an error about invalid key length'
    );
  });

  it('should reject malformed ASN.1 structures', function () {
    // Create an ASN.1 object that is missing the BIT STRING (subjectPublicKey)
    const malformed = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // Only the algorithm identifier, no BIT STRING
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes()
            )
          ]
        )
        // BIT STRING omitted on purpose
      ]
    );

    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(malformed),
      err => /Invalid Key/.test(err.message),
      'Expected an error about an invalid key structure'
    );
  });

  it('should reject a public key whose byte length is not 32 (short)', function () {
    const shortKey = keyPair.publicKey.slice(0, 31);
    const asn1 = buildSubjectPublicKeyInfo(shortKey);
    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(asn1),
      err => /Key length is invalid/.test(err.message),
      'Expected an error about invalid key length'
    );
  });

  it('should reject a public key whose byte length is not 32 (long)', function () {
    const longKey = Buffer.concat([keyPair.publicKey, Buffer.from([0x00])]); // 33 bytes
    const asn1 = buildSubjectPublicKeyInfo(longKey);
    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(asn1),
      err => /Key length is invalid/.test(err.message),
      'Expected an error about invalid key length'
    );
  });

  it('should reject malformed ASN.1 structures (missing BIT STRING)', function () {
    const malformed = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // Only the algorithm identifier, no BIT STRING
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes()
            )
          ]
        )
        // BIT STRING omitted on purpose
      ]
    );

    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(malformed),
      err => /Invalid Key/.test(err.message),
      'Expected an error about an invalid key structure'
    );
  });

  it('should reject a public key when validation fails (invalid ASN.1)', function () {
    // An integer node will never satisfy the publicKeyValidator schema.
    const invalidAsn1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );

    assert.throws(
      () => node_forge.ed25519.publicKeyFromAsn1(invalidAsn1),
      err => err.message === 'Invalid Key.' && Array.isArray(err.errors),
      'Expected an "Invalid Key." error with an errors array'
    );
  });

  it('should reject when the captured OID is missing', function () {
    const restore = stubValidator({
      // deliberately omit `publicKeyOid`
      ed25519PublicKey: new Uint8Array(32)
    });
    try {
      assert.throws(
        () => node_forge.ed25519.publicKeyFromAsn1({}),
        err => /Invalid OID/.test(err.message),
        'Expected an error about missing OID'
      );
    } finally {
      restore();
    }
  });

  it('should reject when the captured OID bytes are malformed', function () {
    const restore = stubValidator({
      publicKeyOid: new Uint8Array([0xff, 0x00]), // invalid DER OID
      ed25519PublicKey: new Uint8Array(32)
    });
    try {
      assert.throws(
        () => node_forge.ed25519.publicKeyFromAsn1({}),
        err => /Invalid OID/.test(err.message),
        'Expected an error from derToOid about malformed OID bytes'
      );
    } finally {
      restore();
    }
  });

  it('should accept a Buffer as the captured public key bytes', function () {
    const expected = Buffer.from([...Array(32).keys()]); // 0x00 .. 0x1f
    const restore = stubValidator({
      publicKeyOid: node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes(),
      ed25519PublicKey: expected
    });
    try {
      const result = node_forge.ed25519.publicKeyFromAsn1({});
      assert.ok(Buffer.isBuffer(result) || result instanceof Uint8Array);
      assert.deepStrictEqual(Buffer.from(result), expected);
    } finally {
      restore();
    }
  });

  it('should accept a Uint8Array as the captured public key bytes', function () {
    const expected = new Uint8Array([...Array(32).keys()]);
    const restore = stubValidator({
      publicKeyOid: node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes(),
      ed25519PublicKey: expected
    });
    try {
      const result = node_forge.ed25519.publicKeyFromAsn1({});
      assert.ok(result instanceof Uint8Array);
      assert.deepStrictEqual(Buffer.from(result), Buffer.from(expected));
    } finally {
      restore();
    }
  });

  it('should reject a captured public key with wrong type (object with length)', function () {
    const fakeObj = { length: 32, toString: () => 'not a buffer' };
    const restore = stubValidator({
      publicKeyOid: node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes(),
      ed25519PublicKey: fakeObj
    });
    try {
      assert.throws(
        () => node_forge.ed25519.publicKeyFromAsn1({}),
        err => /options.message/.test(err.message),
        'Expected a TypeError from messageToNativeBuffer'
      );
    } finally {
      restore();
    }
  });

  it('should reject a captured public key that is null', function () {
    const restore = stubValidator({
      publicKeyOid: node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes(),
      ed25519PublicKey: null
    });
    try {
      assert.throws(
        () => node_forge.ed25519.publicKeyFromAsn1({}),
        err => /cannot read property 'length'/.test(err.message),
        'Expected a TypeError when accessing .length of null'
      );
    } finally {
      restore();
    }
  });

  it('should reject a captured public key without a length property', function () {
    const restore = stubValidator({
      publicKeyOid: node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes(),
      ed25519PublicKey: {}
    });
    try {
      assert.throws(
        () => node_forge.ed25519.publicKeyFromAsn1({}),
        err => /undefined/.test(err.message) || /length/.test(err.message),
        'Expected a TypeError because length is undefined'
      );
    } finally {
      restore();
    }
  });

  it('should ignore extra optional ASN.1 fields after the BIT STRING', function () {
    const asn1 = buildSubjectPublicKeyInfo(keyPair.publicKey);
    // Append a context‑specific optional field (tag [0] IMPLICIT OCTET STRING)
    const optionalField = node_forge.asn1.create(
      node_forge.asn1.Class.CONTEXT_SPECIFIC,
      0,
      false,
      Buffer.from('optional').toString('binary')
    );
    asn1.value.push(optionalField); // mutate the structure

    const extracted = node_forge.ed25519.publicKeyFromAsn1(asn1);
    assert.deepStrictEqual(
      Buffer.from(extracted),
      Buffer.from(keyPair.publicKey),
      'Public key extraction should succeed despite extra optional fields'
    );
  });
});
