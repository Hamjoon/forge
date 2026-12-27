/**
 * Mocha tests for lib/asn1-validator.js (node-forge)
 *
 * These tests cover:
 *   - Successful validation of PrivateKeyInfo structures
 *   - Successful validation of SubjectPublicKeyInfo (Ed25519) structures
 *   - Edge‑case handling (missing fields, wrong types)
 *   - Error scenarios (invalid captures, malformed BIT STRING)
 *
 * Run with:
 *   mocha asn1-validator.test.js
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const asn1Validator = require('node-forge/lib/asn1-validator');

describe('asn1-validator (node‑forge)', function () {
  /**
   * Helper: create a minimal but valid PrivateKeyInfo ASN.1 object.
   *   PrivateKeyInfo ::= SEQUENCE {
   *     version                   INTEGER,
   *     privateKeyAlgorithm       SEQUENCE { algorithm OBJECT IDENTIFIER },
   *     privateKey                OCTET STRING
   *   }
   */
  function createValidPrivateKeyInfo() {
    // version = 0
    const version = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      String.fromCharCode(0)
    );

    // algorithm OID (using rsaEncryption as an example)
    const algorithm = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.2.840.113549.1.1.1' // rsaEncryption
        )
      ]
    );

    // privateKey OCTET STRING (dummy content)
    const privateKey = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'deadbeef' // any binary string works
    );

    // Assemble the PrivateKeyInfo SEQUENCE
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [version, algorithm, privateKey]
    );
  }

  /**
   * Helper: create a minimal but valid SubjectPublicKeyInfo for Ed25519.
   *   SubjectPublicKeyInfo ::= SEQUENCE {
   *     algorithm          SEQUENCE { algorithm OBJECT IDENTIFIER },
   *     subjectPublicKey   BIT STRING (composed, captures raw key)
   *   }
   */
  function createValidEd25519PublicKeyInfo() {
    // algorithm OID for Ed25519
    const algorithm = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          '1.3.101.112' // id‑ed25519
        )
      ]
    );

    // BIT STRING: first byte = number of unused bits (0), rest = raw key bytes
    const rawKey = forge.util.hexToBytes('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef');
    const bitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      String.fromCharCode(0) + rawKey // 0 unused bits + key
    );

    // Assemble the SubjectPublicKeyInfo SEQUENCE
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [algorithm, bitString]
    );
  }

  /** --------------------------------------------------------------
   *  1️⃣  PrivateKeyInfo – happy path
   * -------------------------------------------------------------- */
  it('should validate a correct PrivateKeyInfo structure', function () {
    const pkInfo = createValidPrivateKeyInfo();

    const result = asn1.validate(pkInfo, asn1Validator.privateKeyValidator);
    // The validator returns an object with .valid and .errors (array)
    assert.strictEqual(result.valid, true, 'Validator should mark the structure as valid');
    assert.ok(Array.isArray(result.errors), 'result.errors must be an array');
    assert.strictEqual(result.errors.length, 0, 'No validation errors expected');
    // Captured fields should be present
    assert.strictEqual(result.value.privateKeyVersion, 0, 'Captured version should be 0');
    assert.strictEqual(result.value.privateKeyOid, '1.2.840.113549.1.1.1', 'Captured OID should match rsaEncryption');
    assert.ok(result.value.privateKey, 'privateKey capture should exist');
  });

  /** --------------------------------------------------------------
   *  2️⃣  PrivateKeyInfo – missing version field (edge case)
   * -------------------------------------------------------------- */
  it('should reject PrivateKeyInfo when the version field is missing', function () {
    // Build a PrivateKeyInfo without the version element
    const algorithm = asn1.create(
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
      'deadbeef'
    );
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [algorithm, privateKey] // version omitted
    );

    const result = asn1.validate(malformed, asn1Validator.privateKeyValidator);
    assert.strictEqual(result.valid, false, 'Structure should be invalid');
    assert.ok(result.errors.length > 0, 'Validation errors expected');
    // The first error should mention the missing version capture
    const versionError = result.errors.find(e => /privateKeyVersion/.test(e.message));
    assert.ok(versionError, 'Error should reference missing privateKeyVersion capture');
  });

  /** --------------------------------------------------------------
   *  3️⃣  PrivateKeyInfo – wrong type for version (INTEGER expected)
   * -------------------------------------------------------------- */
  it('should reject PrivateKeyInfo when version is not an INTEGER', function () {
    // version as OCTET STRING (invalid)
    const wrongVersion = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      '00'
    );

    const algorithm = asn1.create(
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
      'deadbeef'
    );

    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [wrongVersion, algorithm, privateKey]
    );

    const result = asn1.validate(malformed, asn1Validator.privateKeyValidator);
    assert.strictEqual(result.valid, false, 'Structure should be invalid due to wrong version type');
    const typeError = result.errors.find(e => /INTEGER/.test(e.message));
    assert.ok(typeError, 'Error should mention expected INTEGER type');
  });

  /** --------------------------------------------------------------
   *  4️⃣  SubjectPublicKeyInfo – happy path (Ed25519)
   * -------------------------------------------------------------- */
  it('should validate a correct SubjectPublicKeyInfo (Ed25519) structure', function () {
    const spki = createValidEd25519PublicKeyInfo();

    const result = asn1.validate(spki, asn1Validator.publicKeyValidator);
    assert.strictEqual(result.valid, true, 'Validator should accept a valid Ed25519 SPKI');
    assert.strictEqual(result.errors.length, 0, 'No validation errors expected');

    // Verify captured OID and BIT STRING value
    assert.strictEqual(result.value.publicKeyOid, '1.3.101.112', 'Captured OID should be Ed25519');
    assert.ok(result.value.ed25519PublicKey, 'ed25519PublicKey capture should exist');
    // The captured key should be exactly the raw key we inserted (as a binary string)
    const expectedKey = forge.util.hexToBytes(
      '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
    );
    assert.strictEqual(result.value.ed25519PublicKey, expectedKey, 'Captured Ed25519 key must match original');
  });

  /** --------------------------------------------------------------
   *  5️⃣  SubjectPublicKeyInfo – missing BIT STRING (edge case)
   * -------------------------------------------------------------- */
  it('should reject SubjectPublicKeyInfo when the BIT STRING is missing', function () {
    const algorithm = asn1.create(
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

    // Build SPKI without the BIT STRING component
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [algorithm] // missing BIT STRING
    );

    const result = asn1.validate(malformed, asn1Validator.publicKeyValidator);
    assert.strictEqual(result.valid, false, 'Structure should be invalid without BIT STRING');
    const bitStringError = result.errors.find(e => /BITSTRING/.test(e.message));
    assert.ok(bitStringError, 'Error should reference missing BIT STRING');
  });

  /** --------------------------------------------------------------
   *  6️⃣  SubjectPublicKeyInfo – malformed BIT STRING (unused bits > 7)
   * -------------------------------------------------------------- */
  it('should reject SubjectPublicKeyInfo when BIT STRING has illegal unused bits count', function () {
    const algorithm = asn1.create(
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

    // First byte = 9 (invalid, must be 0‑7)
    const badBitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      String.fromCharCode(9) + 'invalidkey'
    );

    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [algorithm, badBitString]
    );

    const result = asn1.validate(malformed, asn1Validator.publicKeyValidator);
    assert.strictEqual(result.valid, false, 'Structure should be invalid due to illegal BIT STRING');
    const unusedBitsError = result.errors.find(e => /unused bits/.test(e.message));
    assert.ok(unusedBitsError, 'Error should mention invalid unused bits count');
  });

  /** --------------------------------------------------------------
   *  7️⃣  PublicKeyValidator – captureAsn1 works (full SPKI capture)
   * -------------------------------------------------------------- */
  it('should capture the full SubjectPublicKeyInfo ASN.1 object when captureAsn1 is used', function () {
    const spki = createValidEd25519PublicKeyInfo();

    const result = asn1.validate(spki, asn1Validator.publicKeyValidator);
    assert.strictEqual(result.valid, true, 'Valid SPKI should pass validation');

    // captureAsn1: 'subjectPublicKeyInfo' should contain the original ASN.1 object
    assert.ok(result.value.subjectPublicKeyInfo, 'subjectPublicKeyInfo capture must exist');
    // The captured object must be deeply equal to the original
    assert.deepStrictEqual(result.value.subjectPublicKeyInfo, spki, 'Captured ASN.1 must equal original');
  });

  /** --------------------------------------------------------------
   *  8️⃣  PrivateKeyValidator – captureAsn1 not defined (ensure no side‑effects)
   * -------------------------------------------------------------- */
  it('should not add unexpected capture fields for PrivateKeyInfo validator', function () {
    const pkInfo = createValidPrivateKeyInfo();
    const result = asn1.validate(pkInfo, asn1Validator.privateKeyValidator);
    assert.strictEqual(result.valid, true, 'Valid PrivateKeyInfo should pass validation');

    // The validator does not define captureAsn1, so only the explicit captures should exist
    const allowedCaptures = ['privateKeyVersion', 'privateKeyOid', 'privateKey'];
    const capturedKeys = Object.keys(result.value);
    assert.deepStrictEqual(capturedKeys.sort(), allowedCaptures.sort(),
      'Only the defined captures should be present for PrivateKeyInfo');
  });
});
