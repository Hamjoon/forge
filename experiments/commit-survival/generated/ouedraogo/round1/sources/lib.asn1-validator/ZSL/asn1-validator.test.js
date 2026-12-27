/**
 * asn1-validator.test.js
 *
 * Comprehensive unit‑tests for the `node-forge/lib/asn1-validator` module.
 *
 * The tests verify that the exported validator objects correctly describe the
 * ASN.1 structures for PrivateKeyInfo and SubjectPublicKeyInfo and that they
 * work with `forge.asn1.validate` for both valid and invalid inputs.
 *
 * Run with Mocha:
 *   $ mocha asn1-validator.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const asn1_validator = require('node-forge/lib/asn1-validator');

/**
 * Helper – builds a PrivateKeyInfo ASN.1 structure.
 *
 * @param {number} version        Integer version (normally 0).
 * @param {string} oid            Algorithm OID (e.g. RSA = 1.2.840.113549.1.1.1).
 * @param {string} keyHex         Hex‑encoded private key bytes.
 * @returns {Object} ASN.1 object representing PrivateKeyInfo.
 */
function createPrivateKeyInfo(version, oid, keyHex) {
  // forge expects binary strings for the raw values.
  const versionBytes = forge.util.hexToBytes(
    // Encode the integer using two‑s complement (big‑endian). 0 => 0x00.
    version === 0 ? '00' : version.toString(16).padStart(2, '0')
  );
  const keyBytes = forge.util.hexToBytes(keyHex);

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    // Version (INTEGER)
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, versionBytes),

    // privateKeyAlgorithm (SEQUENCE { algorithm OID })
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oid)
    ]),

    // PrivateKey (OCTETSTRING)
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, keyBytes)
  ]);
}

/**
 * Helper – builds a SubjectPublicKeyInfo ASN.1 structure.
 *
 * @param {string} oid            Algorithm OID (e.g. Ed25519 = 1.3.101.112).
 * @param {string} keyHex         Hex‑encoded public key bytes.
 * @returns {Object} ASN.1 object representing SubjectPublicKeyInfo.
 */
function createSubjectPublicKeyInfo(oid, keyHex) {
  const keyBytes = forge.util.hexToBytes(keyHex);
  // BITSTRING: first byte = number of unused bits (0 for our case)
  const bitStringValue = String.fromCharCode(0) + keyBytes;

  return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
    // AlgorithmIdentifier (SEQUENCE { algorithm OID })
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, oid)
    ]),

    // subjectPublicKey (BITSTRING)
    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, bitStringValue)
  ]);
}

/**
 * Helper – runs `asn1.validate` and normalises the result.
 *
 * @param {Object} asn1Obj ASN.1 object to validate.
 * @param {Object} validator Validator definition.
 * @returns {Object} Normalised result { valid, error, captured }.
 */
function runValidate(asn1Obj, validator) {
  // forge.asn1.validate returns an object with `valid` (bool) and
  // optionally `error` and `captured`.  It never throws.
  return asn1.validate(asn1Obj, validator);
}

/* -------------------------------------------------------------------------- *
 * Begin test suite
 * -------------------------------------------------------------------------- */
describe('asn1-validator module', function () {
  /* -------------------- PrivateKeyInfo validator -------------------- */
  describe('privateKeyValidator', function () {
    it('should expose the expected top‑level descriptor fields', function () {
      const v = asn1_validator.privateKeyValidator;
      assert.strictEqual(v.name, 'PrivateKeyInfo');
      assert.strictEqual(v.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(v.type, asn1.Type.SEQUENCE);
      assert.strictEqual(v.constructed, true);
      assert.ok(Array.isArray(v.value));
      // ensure capture keys exist
      const captures = v.value.map(c => c.capture).filter(Boolean);
      assert.ok(captures.includes('privateKeyVersion'));
      assert.ok(captures.includes('privateKeyOid'));
      assert.ok(captures.includes('privateKey'));
    });

    it('should validate a correctly‑formed PrivateKeyInfo and capture fields', function () {
      const pkInfo = createPrivateKeyInfo(
        0,
        '1.2.840.113549.1.1.1', // rsaEncryption OID
        'deadbeef'              // dummy private key bytes
      );

      const result = runValidate(pkInfo, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, true, `validation failed: ${result.error}`);

      // Captured values are raw binary strings; compare via hex.
      assert.strictEqual(
        forge.util.bytesToHex(result.captured.privateKeyVersion),
        '00',
        'Captured version should be 0'
      );
      assert.strictEqual(
        result.captured.privateKeyOid,
        '1.2.840.113549.1.1.1',
        'Captured OID should match the one we encoded'
      );
      assert.strictEqual(
        forge.util.bytesToHex(result.captured.privateKey),
        'deadbeef',
        'Captured private key bytes should match input'
      );
    });

    it('should reject a PrivateKeyInfo missing the version field', function () {
      // Build a structure identical to the valid one but without the version.
      const malformed = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // AlgorithmIdentifier
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, '1.2.840.113549.1.1.1')
        ]),
        // PrivateKey OCTETSTRING
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          forge.util.hexToBytes('deadbeef'))
      ]);

      const result = runValidate(malformed, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, false);
      assert.ok(result.error, 'An error message should be present for invalid data');
    });

    it('should reject a PrivateKeyInfo with a non‑INTEGER version', function () {
      // Use an OCTETSTRING where the INTEGER is expected.
      const malformed = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          forge.util.hexToBytes('00')), // wrong type
        // AlgorithmIdentifier (still correct)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, '1.2.840.113549.1.1.1')
        ]),
        // PrivateKey
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          forge.util.hexToBytes('deadbeef'))
      ]);

      const result = runValidate(malformed, asn1_validator.privateKeyValidator);
      assert.strictEqual(result.valid, false);
      assert.ok(result.error);
    });
  });

  /* -------------------- SubjectPublicKeyInfo validator -------------------- */
  describe('publicKeyValidator', function () {
    it('should expose the expected top‑level descriptor fields', function () {
      const v = asn1_validator.publicKeyValidator;
      assert.strictEqual(v.name, 'SubjectPublicKeyInfo');
      assert.strictEqual(v.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(v.type, asn1.Type.SEQUENCE);
      assert.strictEqual(v.constructed, true);
      assert.strictEqual(v.captureAsn1, 'subjectPublicKeyInfo');
      // Ensure the capture names used inside the validator are present.
      const inner = v.value;
      const captures = inner.reduce((acc, el) => {
        if (el.capture) acc.push(el.capture);
        if (el.captureBitStringValue) acc.push(el.captureBitStringValue);
        return acc;
      }, []);
      assert.ok(captures.includes('publicKeyOid'));
      assert.ok(captures.includes('ed25519PublicKey'));
    });

    it('should validate a correct Ed25519 SubjectPublicKeyInfo and capture fields', function () {
      const spki = createSubjectPublicKeyInfo(
        '1.3.101.112',                // Ed25519 OID
        '112233445566778899aabbccddeeff' // dummy 16‑byte public key
      );

      const result = runValidate(spki, asn1_validator.publicKeyValidator);
      assert.strictEqual(result.valid, true, `validation failed: ${result.error}`);

      // Captured OID
      assert.strictEqual(result.captured.publicKeyOid, '1.3.101.112');

      // Captured BITSTRING value – should be the raw key bytes (without leading 0x00)
      const expectedKey = forge.util.hexToBytes('112233445566778899aabbccddeeff');
      assert.strictEqual(
        result.captured.ed25519PublicKey,
        expectedKey,
        'Captured Ed25519 public key should match the encoded key'
      );
    });

    it('should reject a SubjectPublicKeyInfo with a missing BITSTRING', function () {
      // Build a structure that has AlgorithmIdentifier but no BITSTRING.
      const malformed = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // AlgorithmIdentifier (correct)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, '1.3.101.112')
        ])
        // No BITSTRING following
      ]);

      const result = runValidate(malformed, asn1_validator.publicKeyValidator);
      assert.strictEqual(result.valid, false);
      assert.ok(result.error);
    });

    it('should reject a SubjectPublicKeyInfo where the BITSTRING has unused bits', function () {
      // Create a BITSTRING where the first byte (unused bits) is non‑zero.
      const keyBytes = forge.util.hexToBytes('11223344');
      const badBitString = String.fromCharCode(5) + keyBytes; // 5 unused bits (illegal for Ed25519)

      const malformed = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // AlgorithmIdentifier
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, '1.3.101.112')
        ]),
        // BITSTRING with non‑zero unused bits count
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, badBitString)
      ]);

      const result = runValidate(malformed, asn1_validator.publicKeyValidator);
      // The validator does not explicitly forbid non‑zero unused bits, but the
      // captureBitStringValue logic expects the first byte to be 0.  Therefore
      // validation should fail.
      assert.strictEqual(result.valid, false);
      assert.ok(result.error);
    });
  });
});
