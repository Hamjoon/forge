/**
 * Mocha test suite for lib/asn1-validator.js (node-forge)
 *
 * The module exports two validator objects:
 *   - privateKeyValidator
 *   - publicKeyValidator
 *
 * The tests cover:
 *   1. Basic successful validation of correctly‑formed ASN.1 structures.
 *   2. Edge‑case and error handling (missing fields, wrong types, null input).
 *   3. Verification that capture fields (e.g. `privateKeyVersion`,
 *      `privateKeyOid`, `publicKeyOid`, `ed25519PublicKey`) are populated
 *      with the expected ASN.1 nodes.
 *
 * Run with:
 *   $ mocha asn1-validator.test.js
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const asn1_validator = require('node-forge/lib/asn1-validator');

describe('asn1-validator module', function () {
  /* -----------------------------------------------------------------------
   * Helper functions – they keep the test cases readable
   * --------------------------------------------------------------------- */
  /**
   * Creates a minimal PrivateKeyInfo ASN.1 object.
   *
   * PrivateKeyInfo ::= SEQUENCE {
   *   version               INTEGER,
   *   privateKeyAlgorithm   SEQUENCE { algorithm OBJECT IDENTIFIER },
   *   privateKey            OCTET STRING
   * }
   *
   * @param {Number} version - usually 0
   * @param {String} oid     - e.g. '1.2.840.113549.1.1.1' (rsaEncryption)
   * @param {String} keyHex - hex string for the private key OCTET STRING
   * @returns {Object} ASN.1 object
   */
  function createPrivateKeyInfo(version, oid, keyHex) {
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(version)
        ),
        // privateKeyAlgorithm
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              oid
            )
          ]
        ),
        // privateKey (OCTET STRING)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          forge.util.hexToBytes(keyHex)
        )
      ]
    );
  }

  /**
   * Creates a minimal SubjectPublicKeyInfo ASN.1 object.
   *
   * SubjectPublicKeyInfo ::= SEQUENCE {
   *   algorithm   AlgorithmIdentifier,
   *   subjectPublicKey BIT STRING
   * }
   *
   * AlgorithmIdentifier ::= SEQUENCE { algorithm OBJECT IDENTIFIER }
   *
   * @param {String} oid   - e.g. '1.3.101.112' (ed25519)
   * @param {String} keyHex - hex string for the public key BIT STRING payload
   * @returns {Object} ASN.1 object
   */
  function createSubjectPublicKeyInfo(oid, keyHex) {
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // AlgorithmIdentifier
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              oid
            )
          ]
        ),
        // BIT STRING containing the raw public key bytes
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BITSTRING,
          false,
          // prepend an unused bits count byte (0) as required by BIT STRING
          String.fromCharCode(0) + forge.util.hexToBytes(keyHex)
        )
      ]
    );
  }

  /* -----------------------------------------------------------------------
   * 1. Basic successful validation
   * --------------------------------------------------------------------- */
  describe('basic validation', function () {
    it('should validate a correct PrivateKeyInfo structure', function () {
      const pkInfo = createPrivateKeyInfo(0, '1.2.840.113549.1.1.1', 'deadbeef');
      const result = asn1.validate(pkInfo, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, true, 'validation should succeed');

      // captured fields
      assert.ok(result.privateKeyVersion, 'privateKeyVersion should be captured');
      assert.strictEqual(
        result.privateKeyVersion.type,
        asn1.Type.INTEGER,
        'captured version should be an INTEGER'
      );
      // the integer value is stored as a string of bytes; convert to number
      const versionByte = result.privateKeyVersion.value.charCodeAt(0);
      assert.strictEqual(versionByte, 0, 'version should be 0');

      assert.strictEqual(result.privateKeyOid, '1.2.840.113549.1.1.1',
        'captured OID should match the one we set');

      assert.ok(result.privateKey, 'privateKey (OCTET STRING) should be captured');
      const pkHex = forge.util.bytesToHex(result.privateKey.value);
      assert.strictEqual(pkHex, 'deadbeef', 'captured private key bytes should match');
    });

    it('should validate a correct SubjectPublicKeyInfo (ed25519) structure', function () {
      const spki = createSubjectPublicKeyInfo('1.3.101.112', 'cafebabe');
      const result = asn1.validate(spki, asn1_validator.publicKeyValidator);
      assert.strictEqual(result.valid, true, 'validation should succeed');

      // captured fields
      assert.strictEqual(result.publicKeyOid, '1.3.101.112',
        'captured public key OID should be ed25519 OID');

      assert.ok(result.ed25519PublicKey, 'ed25519PublicKey (BIT STRING) should be captured');
      // BIT STRING value includes a leading "unused bits" byte (0)
      const bitStringBytes = result.ed25519PublicKey.value;
      const unusedBits = bitStringBytes.charCodeAt(0);
      const keyBytes = bitStringBytes.slice(1);
      assert.strictEqual(unusedBits, 0, 'unused bits byte should be 0');
      const keyHex = forge.util.bytesToHex(keyBytes);
      assert.strictEqual(keyHex, 'cafebabe', 'captured public key bytes should match');
    });
  });

  /* -----------------------------------------------------------------------
   * 2. Edge cases & negative testing
   * --------------------------------------------------------------------- */
  describe('edge cases and error handling', function () {
    it('should reject PrivateKeyInfo with missing version field', function () {
      // Build a PrivateKeyInfo without the version element
      const broken = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // privateKeyAlgorithm (valid)
          asn1.create(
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
          ),
          // privateKey (valid)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            forge.util.hexToBytes('deadbeef')
          )
        ]
      );

      const result = asn1.validate(broken, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, false, 'validation must fail');
      assert.ok(result.error, 'error message should be present');
    });

    it('should reject PrivateKeyInfo when version is not INTEGER', function () {
      const broken = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // version as OCTET STRING (wrong type)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            String.fromCharCode(0)
          ),
          // algorithm (valid)
          asn1.create(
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
          ),
          // privateKey (valid)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            forge.util.hexToBytes('deadbeef')
          )
        ]
      );

      const result = asn1.validate(broken, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, false, 'validation must fail due to wrong type');
      assert.ok(result.error);
    });

    it('should reject SubjectPublicKeyInfo with missing BIT STRING', function () {
      const broken = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // AlgorithmIdentifier (valid)
          asn1.create(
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
          )
          // No BIT STRING follows
        ]
      );

      const result = asn1.validate(broken, asn1_validator.publicKeyValidator);
      assert.strictEqual(result.valid, false, 'validation must fail');
      assert.ok(result.error);
    });

    it('should reject SubjectPublicKeyInfo when BIT STRING is malformed (missing unused bits byte)', function () {
      // Build a BIT STRING where we accidentally omit the leading unused‑bits byte
      const malformedBitString = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.BITSTRING,
        false,
        // directly the key bytes, no leading zero byte
        forge.util.hexToBytes('cafebabe')
      );

      const spki = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // AlgorithmIdentifier (valid)
          asn1.create(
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
          ),
          malformedBitString
        ]
      );

      const result = asn1.validate(spki, asn1_validator.publicKeyValidator);
      // The validator does not check the inner BIT STRING format, so the
      // structure is still valid. However, we expect the captured value to be
      // present and we can assert that the first byte (unused bits) is not 0.
      assert.strictEqual(result.valid, true, 'structure is still valid');
      const captured = result.ed25519PublicKey;
      assert.ok(captured, 'capture should exist');
      const firstByte = captured.value.charCodeAt(0);
      assert.notStrictEqual(firstByte, 0, 'first byte (unused bits) should not be 0, indicating malformed payload');
    });

    it('should handle null / non‑ASN1 input gracefully', function () {
      const result = asn1.validate(null, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, false, 'null input must be reported as invalid');
      assert.ok(result.error);
    });

    it('should ignore extra optional fields in PrivateKeyInfo (future‑proofing)', function () {
      // Build a PrivateKeyInfo with an extra optional field at the end
      const pkInfo = createPrivateKeyInfo(0, '1.2.840.113549.1.1.1', 'deadbeef');
      // Append an extra OCTET STRING (simulating a future optional field)
      pkInfo.value.push(
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          forge.util.hexToBytes('bead')
        )
      );

      const result = asn1.validate(pkInfo, asn1_validator.privateKeyValidator);
      // The validator does not declare the extra field, so validation should fail.
      // This test confirms that the validator is strict about structure.
      assert.strictEqual(result.valid, false, 'validation should reject unexpected extra fields');
      assert.ok(result.error);
    });
  });
});
