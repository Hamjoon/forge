const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyToRSAPublicKey', function () {
  let publicKey; // the RSA public key object used in the tests

  // Generate a deterministic (but still random) RSA key pair once for the suite.
  // Using a small key size keeps the test fast while still exercising the code.
  before(function () {
    // generateKeyPair returns an object {publicKey, privateKey}
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    publicKey = keypair.publicKey;
  });

  after(function () {
    // Clean up the reference to the key – not strictly necessary but keeps
    // the test environment tidy.
    publicKey = null;
  });

  it('should return an ASN.1 SEQUENCE with two INTEGERs (modulus & exponent)', function () {
    const asn1Obj = node_forge.pki.publicKeyToRSAPublicKey(publicKey);

    // Verify the top‑level ASN.1 type
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.constructed, true);
    assert.ok(Array.isArray(asn1Obj.value));
    assert.strictEqual(asn1Obj.value.length, 2);

    // Verify the children are INTEGERs
    const [modulusAsn1, exponentAsn1] = asn1Obj.value;
    assert.strictEqual(modulusAsn1.type, node_forge.asn1.Type.INTEGER);
    assert.strictEqual(exponentAsn1.type, node_forge.asn1.Type.INTEGER);
  });

  it('should produce DER that can be parsed back to the original key', function () {
    // Convert the public key to the raw RSAPublicKey ASN.1 structure
    const rsaPubAsn1 = node_forge.pki.publicKeyToRSAPublicKey(publicKey);

    // Encode to DER bytes
    const derBytes = node_forge.asn1.toDer(rsaPubAsn1).getBytes();

    // Decode the DER back to an ASN.1 object
    const decodedAsn1 = node_forge.asn1.fromDer(derBytes);

    // The decoded object should be structurally identical
    assert.deepStrictEqual(decodedAsn1, rsaPubAsn1);

    // To ensure the numeric values survived the round‑trip, wrap the
    // RSAPublicKey in a SubjectPublicKeyInfo (the public API for parsing)
    const spki = node_forge.pki.publicKeyToSubjectPublicKeyInfo(publicKey);
    // Replace the inner BITSTRING payload with our freshly decoded RSAPublicKey
    spki.value[1].value[0] = decodedAsn1; // BITSTRING -> [ RSAPublicKey ]

    // Encode the whole SPKI, decode it, and use the public API to obtain a key
    const spkiDer = node_forge.asn1.toDer(spki).getBytes();
    const spkiDecoded = node_forge.asn1.fromDer(spkiDer);
    const parsedKey = node_forge.pki.publicKeyFromAsn1(spkiDecoded);

    // Compare modulus and exponent with the original key
    assert.strictEqual(parsedKey.n.compareTo(publicKey.n), 0,
      'Modulus should match after round‑trip');
    assert.strictEqual(parsedKey.e.compareTo(publicKey.e), 0,
      'Exponent should match after round‑trip');
  });

  it('should throw TypeError when input is not a public key object', function () {
    assert.throws(
      () => {
        // Deliberately pass malformed input.
        node_forge.pki.publicKeyToRSAPublicKey(null);
      },
      TypeError,
      'Expected TypeError for malformed input'
    );
  });
});
