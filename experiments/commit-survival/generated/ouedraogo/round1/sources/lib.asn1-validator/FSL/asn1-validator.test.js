const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const asn1_validator = require('node-forge/lib/asn1-validator');

describe('asn1-validator module', function () {
  describe('privateKeyValidator', function () {
    it('has the expected static shape', function () {
      const v = asn1_validator.privateKeyValidator;
      assert.strictEqual(v.name, 'PrivateKeyInfo');
      assert.strictEqual(v.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(v.type, asn1.Type.SEQUENCE);
      assert.strictEqual(v.constructed, true);
      // three children (version, algorithm, privateKey)
      assert.ok(Array.isArray(v.value));
      assert.strictEqual(v.value.length, 3);
      // version capture
      const version = v.value[0];
      assert.strictEqual(version.capture, 'privateKeyVersion');
      // algorithm OID capture
      const algOid = v.value[1].value[0];
      assert.strictEqual(algOid.capture, 'privateKeyOid');
      // private key capture
      const pk = v.value[2];
      assert.strictEqual(pk.capture, 'privateKey');
    });

    it('validates a correct PrivateKeyInfo structure', function () {
      // Build a minimal, valid PrivateKeyInfo ASN.1 structure
      const privateKeyInfo = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // version = 0
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.INTEGER,
            false,
            String.fromCharCode(0)
          ),
          // privateKeyAlgorithm (AlgorithmIdentifier)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              // algorithm OID (use rsaEncryption as example)
              asn1.create(
                asn1.Class.UNIVERSAL,
                asn1.Type.OID,
                false,
                '1.2.840.113549.1.1.1'
              )
            ]
          ),
          // privateKey (OCTET STRING)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            'deadbeef'
          )
        ]
      );

      const capture = {};
      const ok = asn1.validate(privateKeyInfo, asn1_validator.privateKeyValidator, capture);
      assert.strictEqual(ok, true, 'validation should succeed');
      // Verify captured values
      assert.strictEqual(capture.privateKeyVersion, String.fromCharCode(0));
      assert.strictEqual(capture.privateKeyOid, '1.2.840.113549.1.1.1');
      assert.strictEqual(capture.privateKey, 'deadbeef');
    });

    it('fails validation when version is not an INTEGER', function () {
      const invalid = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // version is a BITSTRING (invalid)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.BITSTRING,
            false,
            '\x00'
          ),
          // algorithm identifier (valid)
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
          // privateKey OCTETSTRING
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            'deadbeef'
          )
        ]
      );

      const capture = {};
      const ok = asn1.validate(invalid, asn1_validator.privateKeyValidator, capture);
      assert.strictEqual(ok, false, 'validation must fail for wrong version type');
      // No captures should have been set
      assert.deepStrictEqual(capture, {});
    });

    it('fails validation when the algorithm OID is missing', function () {
      const missingOid = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // version = 0
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.INTEGER,
            false,
            String.fromCharCode(0)
          ),
          // algorithm identifier (empty SEQUENCE)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [] // no OID child
          ),
          // privateKey OCTETSTRING
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            'deadbeef'
          )
        ]
      );

      const capture = {};
      const ok = asn1.validate(missingOid, asn1_validator.privateKeyValidator, capture);
      assert.strictEqual(ok, false, 'validation must fail when algorithm OID is absent');
      assert.deepStrictEqual(capture, {});
    });
  });

  describe('publicKeyValidator', function () {
    it('has the expected static shape', function () {
      const v = asn1_validator.publicKeyValidator;
      assert.strictEqual(v.name, 'SubjectPublicKeyInfo');
      assert.strictEqual(v.tagClass, asn1.Class.UNIVERSAL);
      assert.strictEqual(v.type, asn1.Type.SEQUENCE);
      assert.strictEqual(v.constructed, true);
      assert.strictEqual(v.captureAsn1, 'subjectPublicKeyInfo');
      // Verify that the BITSTRING capture is defined
      const bitStringCapture = v.value.find(
        (c) => c.captureBitStringValue === 'ed25519PublicKey'
      );
      assert.ok(bitStringCapture, 'BITSTRING capture for ed25519PublicKey must exist');
    });

    it('validates a correct SubjectPublicKeyInfo (ed25519) structure and captures fields', function () {
      // Example OID for Ed25519: 1.3.101.112
      const ed25519Oid = '1.3.101.112';
      const publicKeyBytes = '\x01\x02\x03\x04'; // dummy key bytes

      const subjectPublicKeyInfo = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // AlgorithmIdentifier SEQUENCE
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
                ed25519Oid
              )
            ]
          ),
          // BITSTRING containing the public key (no unused bits)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.BITSTRING,
            false,
            // first byte = number of unused bits (0), followed by key bytes
            String.fromCharCode(0) + publicKeyBytes
          )
        ]
      );

      const capture = {};
      const ok = asn1.validate(subjectPublicKeyInfo, asn1_validator.publicKeyValidator, capture);
      assert.strictEqual(ok, true, 'validation should succeed for a valid ed25519 key');

      // Verify captures
      assert.strictEqual(capture.publicKeyOid, ed25519Oid);
      // The captured BITSTRING value should be the raw key bytes (without the leading unused‑bits byte)
      assert.strictEqual(capture.ed25519PublicKey, publicKeyBytes);
      // The whole ASN.1 object should be captured under the name defined by captureAsn1
      assert.ok(capture.subjectPublicKeyInfo);
      assert.deepStrictEqual(capture.subjectPublicKeyInfo, subjectPublicKeyInfo);
    });

    it('fails validation when the BITSTRING is missing', function () {
      const ed25519Oid = '1.3.101.112';
      const spkiMissingBitString = asn1.create(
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
              asn1.create(
                asn1.Class.UNIVERSAL,
                asn1.Type.OID,
                false,
                ed25519Oid
              )
            ]
          )
          // No BITSTRING child
        ]
      );

      const capture = {};
      const ok = asn1.validate(spkiMissingBitString, asn1_validator.publicKeyValidator, capture);
      assert.strictEqual(ok, false, 'validation must fail when BITSTRING is absent');
      // No captures should be present
      assert.deepStrictEqual(capture, {});
    });

    it('fails validation when the algorithm OID is not an OID type', function () {
      const invalidAlg = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // AlgorithmIdentifier with wrong child type (INTEGER instead of OID)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
              asn1.create(
                asn1.Class.UNIVERSAL,
                asn1.Type.INTEGER,
                false,
                String.fromCharCode(1)
              )
            ]
          ),
          // BITSTRING (valid dummy)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.BITSTRING,
            false,
            String.fromCharCode(0) + '\xAA\xBB'
          )
        ]
      );

      const capture = {};
      const ok = asn1.validate(invalidAlg, asn1_validator.publicKeyValidator, capture);
      assert.strictEqual(ok, false, 'validation must fail when algorithm identifier is not an OID');
      assert.deepStrictEqual(capture, {});
    });
  });
});
