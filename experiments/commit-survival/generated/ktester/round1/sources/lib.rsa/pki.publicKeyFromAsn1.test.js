const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyFromAsn1', function () {
  let publicKey; // RSA public key that will be reused in the tests

  // Generate a small RSA key‑pair once for the whole suite.
  before(function () {
    // generateKeyPair without a callback returns the keys synchronously.
    // Use a modest size to keep the test fast.
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    publicKey = keypair.publicKey;
  });

  beforeEach(function () {
    // No per‑test setup needed at the moment.
  });

  afterEach(function () {
    // No per‑test teardown needed at the moment.
  });

  after(function () {
    // Nothing to clean up globally.
  });

  it('should parse a SubjectPublicKeyInfo ASN.1 structure correctly', function () {
    // Convert the public key to a SubjectPublicKeyInfo ASN.1 object.
    const spkiAsn1 = node_forge.pki.publicKeyToAsn1(publicKey);

    // Use the focal function to read it back.
    const parsedKey = node_forge.pki.publicKeyFromAsn1(spkiAsn1);

    // The modulus (n) and exponent (e) must match the original key.
    assert.strictEqual(parsedKey.n.toString(16), publicKey.n.toString(16));
    assert.strictEqual(parsedKey.e.toString(16), publicKey.e.toString(16));
  });

  it('should parse a raw RSAPublicKey ASN.1 structure correctly', function () {
    // Directly create the RSAPublicKey ASN.1 object (no outer SPKI wrapper).
    const rsaPubAsn1 = node_forge.pki.publicKeyToRSAPublicKey(publicKey);

    // The focal function should also accept this form.
    const parsedKey = node_forge.pki.publicKeyFromAsn1(rsaPubAsn1);

    assert.strictEqual(parsedKey.n.toString(16), publicKey.n.toString(16));
    assert.strictEqual(parsedKey.e.toString(16), publicKey.e.toString(16));
  });

  it('should throw an error when the OID is not RSA', function () {
    const asn1 = node_forge.asn1;
    const util = node_forge.util;

    // OID for an EC public key (just an example of a non‑RSA OID).
    const ecOid = '1.2.840.10045.2.1';

    // Build an AlgorithmIdentifier with the EC OID.
    const algId = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(ecOid).getBytes()
        ),
        // NULL parameters (required for the structure)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
      ]
    );

    // Build a SubjectPublicKeyInfo that contains a *valid* RSA public key
    // but with the wrong algorithm OID.
    const spkiWrongOid = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        algId,
        // subjectPublicKey (BIT STRING) wrapping the RSAPublicKey ASN.1
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BITSTRING,
          false,
          [node_forge.pki.publicKeyToRSAPublicKey(publicKey)]
        )
      ]
    );

    // The function must reject this with an error that mentions the OID.
    assert.throws(
      () => node_forge.pki.publicKeyFromAsn1(spkiWrongOid),
      err => err instanceof Error && /Unknown OID/.test(err.message)
    );
  });

    it('should throw appropriate errors for invalid inputs', function () {
        const asn1 = node_forge.asn1;
        const util = node_forge.util;
        const pki = node_forge.pki;
    
        // Helper to create a BigInteger from hex – not needed directly here,
        // but kept for symmetry with other tests.
        const cases = [
          {
            description: 'SubjectPublicKeyInfo with a non‑RSA OID (EC OID) and empty key',
            // Build the malformed SPKI.
            obj: asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                // AlgorithmIdentifier with EC OID.
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.SEQUENCE,
                  true,
                  [
                    asn1.create(
                      asn1.Class.UNIVERSAL,
                      asn1.Type.OID,
                      false,
                      asn1.oidToDer('1.2.840.10045.2.1').getBytes()
                    ),
                    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
                  ]
                ),
                // subjectPublicKey BITSTRING – empty (no RSA key present)
                asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, [])
              ]
            ),
            // Expected error message fragment.
            expected: /Unknown OID/
          },
          {
            description: 'SubjectPublicKeyInfo with RSA OID but missing embedded RSAPublicKey',
            obj: asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                // AlgorithmIdentifier with correct RSA OID.
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.SEQUENCE,
                  true,
                  [
                    asn1.create(
                      asn1.Class.UNIVERSAL,
                      asn1.Type.OID,
                      false,
                      asn1.oidToDer(pki.oids.rsaEncryption).getBytes()
                    ),
                    asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
                  ]
                ),
                // subjectPublicKey BITSTRING – empty (RSA key omitted)
                asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, [])
              ]
            ),
            expected: /does not contain an RSAPublicKey/
          },
          {
            description: 'Direct RSAPublicKey missing the modulus (only exponent present)',
            obj: asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                // Exponent only (INTEGER 0x010001 = 65537)
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.INTEGER,
                  false,
                  util.hexToBytes('010001')
                )
              ]
            ),
            expected: /does not contain an RSAPublicKey/
          },
          {
            description: 'Null value passed instead of an ASN.1 object',
            obj: null,
            expected: /does not contain an RSAPublicKey/
          },
          {
            description: 'RSAPublicKey with malformed exponent (OCTETSTRING instead of INTEGER)',
            obj: asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                // Modulus (dummy value)
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.INTEGER,
                  false,
                  util.hexToBytes('00AABB')
                ),
                // Exponent encoded as OCTETSTRING – wrong type
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  util.hexToBytes('010001')
                )
              ]
            ),
            expected: /does not contain an RSAPublicKey/
          }
        ];
    
        // Iterate over each case and assert that the correct error is thrown.
        cases.forEach(testCase => {
          assert.throws(
            () => pki.publicKeyFromAsn1(testCase.obj),
            err => err instanceof Error && testCase.expected.test(err.message),
            `Failed case: ${testCase.description}`
          );
        });
      });
});
