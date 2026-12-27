const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const util = node_forge.util;
const oids = node_forge.oids;

describe('ed25519.privateKeyFromAsn1', function () {
  // Variables that will be reused across tests
  let validSeed;      // 32‑byte binary string
  let validAsn1;      // ASN.1 object that encodes the seed
  let invalidOidAsn1; // Same as above but with a wrong OID

  /**
   * Helper: builds a PrivateKeyInfo ASN.1 structure for Ed25519.
   * @param {string} seedBinary - 32‑byte binary string.
   * @param {string} oid - OID to use for the algorithm identifier (dotted string).
   * @returns {Object} ASN.1 object.
   */
  function buildPrivateKeyInfo(seedBinary, oid) {
    // Inner OCTET STRING that actually holds the 32‑byte seed.
    const innerOctet = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      seedBinary
    );

    // The outer OCTET STRING must contain the DER encoding of the inner OCTET STRING.
    const outerOctetBytes = asn1.toDer(innerOctet).getBytes();

    // DER‑encoded OID for the algorithm identifier.
    const oidDer = asn1.oidToDer(oid).getBytes();

    // PrivateKeyInfo ::= SEQUENCE {
    //   version                   INTEGER,
    //   privateKeyAlgorithm       AlgorithmIdentifier,
    //   privateKey                OCTET STRING,
    //   attributes            [0] IMPLICIT SET OF Attribute OPTIONAL }
    return asn1.create(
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
        // privateKeyAlgorithm = { algorithm OID, parameters OPTIONAL }
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID (DER‑encoded)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              oidDer
            )
            // No parameters for Ed25519
          ]
        ),
        // privateKey = OCTET STRING wrapping the DER‑encoded inner OCTET STRING
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          outerOctetBytes
        )
      ]
    );
  }

  before(function () {
    // Generate a deterministic seed for reproducibility
    const hexSeed = '1f2e3d4c5b6a79888796a5b4c3d2e1f0' +
                    '0f1e2d3c4b5a69788796a5b4c3d2e1f0';
    validSeed = util.hexToBytes(hexSeed); // 32‑byte binary string

    // Build a correct ASN.1 PrivateKeyInfo structure
    validAsn1 = buildPrivateKeyInfo(validSeed, oids.EdDSA25519);

    // Build an ASN.1 structure with a wrong OID (e.g., 1.2.3)
    invalidOidAsn1 = buildPrivateKeyInfo(validSeed, '1.2.3');
  });

  it('should correctly extract the 32‑byte private key from valid ASN.1', function () {
    const result = node_forge.ed25519.privateKeyFromAsn1(validAsn1);
    const returnedBytes = Buffer.from(result.privateKeyBytes);
    const expectedBytes = Buffer.from(validSeed, 'binary');
    assert.strictEqual(returnedBytes.length, 32, 'private key length must be 32 bytes');
    assert.deepStrictEqual(returnedBytes, expectedBytes, 'extracted private key bytes must match the original seed');
  });

  it('should throw an error when the OID is not Ed25519', function () {
    assert.throws(
      () => node_forge.ed25519.privateKeyFromAsn1(invalidOidAsn1),
      /Invalid OID/,
      'expected an error about an invalid OID'
    );
  });

  it('should throw an error for malformed ASN.1 (missing privateKey field)', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0)
        ),
        // algorithm identifier (correct OID)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids.EdDSA25519).getBytes()
            )
          ]
        )
        // privateKey omitted
      ]
    );

    assert.throws(
      () => node_forge.ed25519.privateKeyFromAsn1(malformed),
      /Invalid Key/,
      'expected an error about an invalid key structure'
    );
  });

  it('should throw "Invalid Key." when ASN.1 validation fails', function () {
    // Force validation to fail and capture a mock error.
    const originalValidate = asn1.validate;
    asn1.validate = function (obj, validator, capture, errors) {
      errors.push({message: 'mock validation error'});
      return false;
    };

    try {
      const malformed = {}; // content irrelevant – validation is stubbed
      assert.throws(
        () => node_forge.ed25519.privateKeyFromAsn1(malformed),
        err => err instanceof Error &&
               err.message === 'Invalid Key.' &&
               Array.isArray(err.errors) &&
               err.errors.length === 1,
        'expected an "Invalid Key." error with attached validation errors'
      );
    } finally {
      // Restore original implementation
      asn1.validate = originalValidate;
    }
  });

  it('should correctly unwrap the nested OCTET STRING and return the seed', function () {
    // Stub dependent functions so that validation passes and fromDer returns the raw seed.
    const originalValidate = asn1.validate;
    const originalFromDer = asn1.fromDer;
    asn1.validate = () => true;
    asn1.fromDer = () => ({value: validSeed});

    try {
      const result = node_forge.ed25519.privateKeyFromAsn1(validAsn1);
      const returned = Buffer.from(result.privateKeyBytes);
      const expected = Buffer.from(validSeed, 'binary');

      assert.strictEqual(returned.length, 32);
      assert.deepStrictEqual(returned, expected);
    } finally {
      asn1.validate = originalValidate;
      asn1.fromDer = originalFromDer;
    }
  });

  it('should propagate errors thrown by forge.asn1.derToOid', function () {
    const originalValidate = asn1.validate;
    const originalDerToOid = asn1.derToOid;
    asn1.validate = () => true;
    asn1.derToOid = () => {
      throw new TypeError('malformed OID DER');
    };

    try {
      assert.throws(
        () => node_forge.ed25519.privateKeyFromAsn1(validAsn1),
        err => err instanceof TypeError && /malformed OID DER/.test(err.message),
        'expected the TypeError from derToOid to propagate'
      );
    } finally {
      asn1.validate = originalValidate;
      asn1.derToOid = originalDerToOid;
    }
  });

  it('should propagate errors thrown by forge.asn1.fromDer', function () {
    const originalValidate = asn1.validate;
    const originalFromDer = asn1.fromDer;
    asn1.validate = () => true;
    asn1.fromDer = () => {
      throw new Error('Invalid DER encoding');
    };

    try {
      assert.throws(
        () => node_forge.ed25519.privateKeyFromAsn1(validAsn1),
        err => err instanceof Error && /Invalid DER encoding/.test(err.message),
        'expected the Error from fromDer to propagate'
      );
    } finally {
      asn1.validate = originalValidate;
      asn1.fromDer = originalFromDer;
    }
  });

  it('should throw when the object returned by fromDer lacks a `value` property', function () {
    const originalValidate = asn1.validate;
    const originalFromDer = asn1.fromDer;
    asn1.validate = () => true;
    asn1.fromDer = () => ({});

    try {
      assert.throws(
        () => node_forge.ed25519.privateKeyFromAsn1(validAsn1),
        err => err instanceof TypeError &&
               /"options.message" or "options.md" not specified/.test(err.message),
        'expected a TypeError from messageToNativeBuffer'
      );
    } finally {
      asn1.validate = originalValidate;
      asn1.fromDer = originalFromDer;
    }
  });

  it('should throw when the `value` from fromDer is of an unsupported type', function () {
    const originalValidate = asn1.validate;
    const originalFromDer = asn1.fromDer;
    asn1.validate = () => true;
    asn1.fromDer = () => ({value: 12345});

    try {
      assert.throws(
        () => node_forge.ed25519.privateKeyFromAsn1(validAsn1),
        err => err instanceof TypeError &&
               /"options.message" must be a node\.js Buffer/.test(err.message),
        'expected a TypeError about unsupported message type'
      );
    } finally {
      asn1.validate = originalValidate;
      asn1.fromDer = originalFromDer;
    }
  });
});
