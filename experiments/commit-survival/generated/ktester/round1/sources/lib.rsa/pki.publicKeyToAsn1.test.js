const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyToAsn1', function () {
  // will hold a generated RSA key‑pair
  let keypair;

  before(function () {
    // generate a small RSA key‑pair synchronously for speed;
    // 512‑bit keys are sufficient for structural tests.
    keypair = node_forge.pki.rsa.generateKeyPair(512);
  });

  after(function () {
    // cleanup reference
    keypair = null;
  });

  it('should return a SubjectPublicKeyInfo ASN.1 object', function () {
    const spkiAsn1 = node_forge.pki.publicKeyToAsn1(keypair.publicKey);
    // basic sanity checks
    assert.ok(spkiAsn1, 'Returned object is falsy');
    assert.strictEqual(
      spkiAsn1.type,
      node_forge.asn1.Type.SEQUENCE,
      'Top‑level should be a SEQUENCE'
    );
    assert.strictEqual(
      spkiAsn1.constructed,
      true,
      'Top‑level should be constructed'
    );
  });

  it('should validate against the publicKeyValidator', function () {
    const spkiAsn1 = node_forge.pki.publicKeyToAsn1(keypair.publicKey);
    const capture = {};
    const errors = [];

    const valid = node_forge.asn1.validate(
      spkiAsn1,
      node_forge.pki.rsa.publicKeyValidator,
      capture,
      errors
    );

    assert.strictEqual(valid, true, `ASN.1 validation failed: ${errors.join(', ')}`);

    // ensure the captured modulus and exponent match the original key
    const capturedModulus = node_forge.util.createBuffer(capture.publicKeyModulus).toHex();
    const capturedExponent = node_forge.util.createBuffer(capture.publicKeyExponent).toHex();

    assert.strictEqual(
      capturedModulus,
      keypair.publicKey.n.toString(16),
      'Captured modulus does not match original'
    );
    assert.strictEqual(
      capturedExponent,
      keypair.publicKey.e.toString(16),
      'Captured exponent does not match original'
    );
  });

  it('should round‑trip via DER encoding/decoding', function () {
    const spkiAsn1 = node_forge.pki.publicKeyToAsn1(keypair.publicKey);
    const derBytes = node_forge.asn1.toDer(spkiAsn1).getBytes();

    // decode back to ASN.1 and reconstruct the public key
    const parsedAsn1 = node_forge.asn1.fromDer(derBytes);
    const roundTripKey = node_forge.pki.publicKeyFromAsn1(parsedAsn1);

    // compare modulus and exponent
    assert.strictEqual(
      roundTripKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Round‑trip modulus mismatch'
    );
    assert.strictEqual(
      roundTripKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Round‑trip exponent mismatch'
    );
  });
});
