/**
 * Mocha test suite for the `node-forge/lib/asn1-validator` module.
 *
 * The module exports two validator objects (not functions):
 *   - `privateKeyValidator`
 *   - `publicKeyValidator`
 *
 * The tests verify that:
 *   1. The objects exist and have the expected structure.
 *   2. They correctly validate well‑formed ASN.1 structures.
 *   3. They reject malformed structures and expose appropriate error information.
 *
 * Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;

// The module under test
const asn1_validator = require('node-forge/lib/asn1-validator');

/**
 * Helper: create a minimal, valid PrivateKeyInfo ASN.1 object.
 *
 * PrivateKeyInfo ::= SEQUENCE {
 *   version                   INTEGER,
 *   privateKeyAlgorithm       AlgorithmIdentifier,
 *   privateKey                OCTET STRING
 * }
 *
 * AlgorithmIdentifier ::= SEQUENCE {
 *   algorithm                 OBJECT IDENTIFIER
 *   // parameters OPTIONAL omitted for simplicity
 * }
 */
function makeValidPrivateKeyInfo() {
  // version = 0
  const version = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.INTEGER,
    false,
    String.fromCharCode(0) // integer 0 encoded as a single zero byte
  );

  // privateKeyAlgorithm = { algorithm: 1.2.840.113549.1.1.1 (rsaEncryption) }
  const algorithmIdentifier = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        '1.2.840.113549.1.1.1' // rsaEncryption OID
      )
    ]
  );

  // privateKey = OCTET STRING (dummy content)
  const privateKey = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OCTETSTRING,
    false,
    'DEADBEEF' // arbitrary binary data (as a string)
  );

  // Assemble the PrivateKeyInfo SEQUENCE
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [version, algorithmIdentifier, privateKey]
  );
}

/**
 * Helper: create a minimal, valid SubjectPublicKeyInfo ASN.1 object.
 *
 * SubjectPublicKeyInfo ::= SEQUENCE {
 *   algorithm                  AlgorithmIdentifier,
 *   subjectPublicKey           BIT STRING
 * }
 *
 * For the purpose of these tests we use the Ed25519 OID
 * (1.3.101.112) and a 32‑byte dummy public key.
 */
function makeValidPublicKeyInfo() {
  // AlgorithmIdentifier with Ed25519 OID
  const algorithmIdentifier = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        '1.3.101.112' // Ed25519 OID
      )
    ]
  );

  // BIT STRING: first byte = number of unused bits (0), followed by 32 dummy bytes
  const dummyPublicKey = '\x00' + '\x00'.repeat(32);
  const subjectPublicKey = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.BITSTRING,
    false,
    dummyPublicKey
  );

  // Assemble the SubjectPublicKeyInfo SEQUENCE
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [algorithmIdentifier, subjectPublicKey]
  );
}

/**
 * Helper: create an invalid PrivateKeyInfo (missing the version field).
 */
function makeInvalidPrivateKeyInfo_MissingVersion() {
  const algorithmIdentifier = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        '1.2.840.113549.1.1.1'
      )
    ]
  );

  const privateKey = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OCTETSTRING,
    false,
    'BAD'
  );

  // Note: version component omitted deliberately
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [algorithmIdentifier, privateKey]
  );
}

/**
 * Helper: create an invalid SubjectPublicKeyInfo (BIT STRING missing).
 */
function makeInvalidPublicKeyInfo_MissingBitString() {
  const algorithmIdentifier = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        '1.3.101.112'
      )
    ]
  );

  // Omit the BIT STRING entirely
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [algorithmIdentifier]
  );
}

/**
 * -------------------------------------------------------------------------
 * Exported members inspection
 * -------------------------------------------------------------------------
 */
describe('asn1-validator module exports', function () {
  it('should export an object named privateKeyValidator', function () {
    assert.ok(asn1_validator.privateKeyValidator);
    assert.strictEqual(typeof asn1_validator.privateKeyValidator, 'object');
  });

  it('should export an object named publicKeyValidator', function () {
    assert.ok(asn1_validator.publicKeyValidator);
    assert.strictEqual(typeof asn1_validator.publicKeyValidator, 'object');
  });

  it('privateKeyValidator should contain the expected top‑level fields', function () {
    const v = asn1_validator.privateKeyValidator;
    assert.strictEqual(v.name, 'PrivateKeyInfo');
    assert.strictEqual(v.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(v.type, asn1.Type.SEQUENCE);
    assert.strictEqual(v.constructed, true);
    assert.ok(Array.isArray(v.value));
    assert.strictEqual(v.value.length, 3);
  });

  it('publicKeyValidator should contain the expected top‑level fields', function () {
    const v = asn1_validator.publicKeyValidator;
    assert.strictEqual(v.name, 'SubjectPublicKeyInfo');
    assert.strictEqual(v.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(v.type, asn1.Type.SEQUENCE);
    assert.strictEqual(v.constructed, true);
    assert.ok(v.captureAsn1 === 'subjectPublicKeyInfo');
    assert.ok(Array.isArray(v.value));
    assert.strictEqual(v.value.length, 2);
  });
});

/**
 * -------------------------------------------------------------------------
 * Validation of correct structures
 * -------------------------------------------------------------------------
 */
describe('Valid ASN.1 structures', function () {
  it('should validate a correct PrivateKeyInfo and capture fields', function () {
    const pkInfo = makeValidPrivateKeyInfo();
    const capture = {};

    const result = asn1.validate(
      asn1_validator.privateKeyValidator,
      pkInfo,
      capture
    );

    // Forge's validate returns an object: { result: Boolean, errors: Array }
    assert.strictEqual(result.result, true, 'validation should succeed');
    assert.deepStrictEqual(result.errors, [], 'no errors expected');

    // Verify captured values
    assert.ok('privateKeyVersion' in capture);
    // version 0 is encoded as a single zero byte; we just check presence
    assert.strictEqual(capture.privateKeyVersion, String.fromCharCode(0));

    assert.ok('privateKeyOid' in capture);
    assert.strictEqual(capture.privateKeyOid, '1.2.840.113549.1.1.1');

    assert.ok('privateKey' in capture);
    assert.strictEqual(capture.privateKey, 'DEADBEEF');
  });

  it('should validate a correct SubjectPublicKeyInfo and capture fields', function () {
    const spki = makeValidPublicKeyInfo();
    const capture = {};

    const result = asn1.validate(
      asn1_validator.publicKeyValidator,
      spki,
      capture
    );

    assert.strictEqual(result.result, true, 'validation should succeed');
    assert.deepStrictEqual(result.errors, [], 'no errors expected');

    // Captured OID
    assert.ok('publicKeyOid' in capture);
    assert.strictEqual(capture.publicKeyOid, '1.3.101.112');

    // Captured BIT STRING value (raw string)
    assert.ok('ed25519PublicKey' in capture);
    // The first byte of a BIT STRING is the number of unused bits (0)
    const expectedBitString = '\x00' + '\x00'.repeat(32);
    assert.strictEqual(capture.ed25519PublicKey, expectedBitString);

    // Capture of the whole ASN.1 object
    assert.ok('subjectPublicKeyInfo' in capture);
    assert.strictEqual(capture.subjectPublicKeyInfo, spki);
  });
});

/**
 * -------------------------------------------------------------------------
 * Edge cases & negative tests
 * -------------------------------------------------------------------------
 */
describe('Invalid ASN.1 structures (edge cases)', function () {
  it('should reject PrivateKeyInfo missing the version field', function () {
    const invalidPkInfo = makeInvalidPrivateKeyInfo_MissingVersion();
    const capture = {};

    const result = asn1.validate(
      asn1_validator.privateKeyValidator,
      invalidPkInfo,
      capture
    );

    assert.strictEqual(result.result, false, 'validation must fail');
    // At least one error should be reported
    assert.ok(Array.isArray(result.errors));
    assert.ok(result.errors.length > 0, 'errors array should not be empty');

    // No captures should be present for missing fields
    assert.ok(!('privateKeyVersion' in capture));
    assert.ok(!('privateKeyOid' in capture));
    assert.ok(!('privateKey' in capture));
  });

  it('should reject SubjectPublicKeyInfo missing the BIT STRING', function () {
    const invalidSpki = makeInvalidPublicKeyInfo_MissingBitString();
    const capture = {};

    const result = asn1.validate(
      asn1_validator.publicKeyValidator,
      invalidSpki,
      capture
    );

    assert.strictEqual(result.result, false, 'validation must fail');
    assert.ok(Array.isArray(result.errors));
    assert.ok(result.errors.length > 0, 'errors array should not be empty');

    // OID capture may still be present because the first component is valid
    assert.ok('publicKeyOid' in capture);
    assert.strictEqual(capture.publicKeyOid, '1.3.101.112');

    // No BIT STRING capture because it was absent
    assert.ok(!('ed25519PublicKey' in capture));
  });

  it('should reject PrivateKeyInfo where version is of wrong type (BIT STRING)', function () {
    // Build a PrivateKeyInfo where the version component is a BIT STRING
    const wrongVersion = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '\x00' // dummy bitstring
    );

    const algorithmIdentifier = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.2.840.113549.1.1.1'
        )
      ]
    );

    const privateKey = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'DEAD'
    );

    const malformedPkInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [wrongVersion, algorithmIdentifier, privateKey]
    );

    const capture = {};

    const result = asn1.validate(
      asn1_validator.privateKeyValidator,
      malformedPkInfo,
      capture
    );

    assert.strictEqual(result.result, false, 'validation must fail due to wrong type');
    assert.ok(result.errors.length > 0);
    // No captures for version because it failed type check
    assert.ok(!('privateKeyVersion' in capture));
  });

  it('should reject SubjectPublicKeyInfo with an unexpected constructed BIT STRING', function () {
    const algorithmIdentifier = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.3.101.112'
        )
      ]
    );

    // Constructed BIT STRING (illegal for this validator)
    const constructedBitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      true, // constructed flag set to true (invalid per validator)
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          '\x00'.repeat(32)
        )
      ]
    );

    const malformedSpki = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [algorithmIdentifier, constructedBitString]
    );

    const capture = {};

    const result = asn1.validate(
      asn1_validator.publicKeyValidator,
      malformedSpki,
      capture
    );

    assert.strictEqual(result.result, false, 'validation must fail due to constructed BIT STRING');
    assert.ok(result.errors.length > 0);
    // OID still captured
    assert.ok('publicKeyOid' in capture);
    // No ed25519PublicKey capture because the BIT STRING did not match the validator
    assert.ok(!('ed25519PublicKey' in capture));
  });
});

/**
 * -------------------------------------------------------------------------
 * Additional sanity checks (ensuring capture objects are not polluted)
 * -------------------------------------------------------------------------
 */
describe('Capture object isolation', function () {
  it('should not retain previous captures between validations', function () {
    const validPkInfo = makeValidPrivateKeyInfo();
    const capture1 = {};

    const result1 = asn1.validate(
      asn1_validator.privateKeyValidator,
      validPkInfo,
      capture1
    );
    assert.strictEqual(result1.result, true);
    assert.ok('privateKeyVersion' in capture1);

    // Run a validation that fails
    const invalidPkInfo = makeInvalidPrivateKeyInfo_MissingVersion();
    const capture2 = {};

    const result2 = asn1.validate(
      asn1_validator.privateKeyValidator,
      invalidPkInfo,
      capture2
    );
    assert.strictEqual(result2.result, false);
    // capture2 must NOT contain fields from the previous successful validation
    assert.ok(!('privateKeyVersion' in capture2));
    assert.ok(!('privateKeyOid' in capture2));
    assert.ok(!('privateKey' in capture2));
  });
});
