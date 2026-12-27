let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.publicKeyFromAsn1', function(done) {
    // generate a small RSA key pair (synchronous)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the public key to ASN.1 (SubjectPublicKeyInfo)
    const spkiAsn1 = node_forge.pki.publicKeyToAsn1(keypair.publicKey);

    // Recover the public key from the ASN.1 structure
    const recoveredKey = node_forge.pki.publicKeyFromAsn1(spkiAsn1);

    // Verify that modulus and exponent match the original key
    assert.strictEqual(
      recoveredKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Modulus should be identical after round‑trip conversion'
    );
    assert.strictEqual(
      recoveredKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Exponent should be identical after round‑trip conversion'
    );

    // -----------------------------------------------------------------
    // Negative test: tamper with the OID so that it is not rsaEncryption
    // The OID is located at spkiAsn1.value[0].value[0] (AlgorithmIdentifier)

    // Clone the ASN.1 structure by round‑tripping through DER.
    // This avoids the missing node_forge.util.clone function.
    const derBytes = node_forge.asn1.toDer(spkiAsn1).getBytes();
    const badSpki = node_forge.asn1.fromDer(derBytes);

    // Change OID to something unknown (e.g., 1.2.3.4)
    badSpki.value[0].value[0].value = '1.2.3.4';

    // Expect publicKeyFromAsn1 to throw an error about unknown OID
    assert.throws(
      () => node_forge.pki.publicKeyFromAsn1(badSpki),
      err => err instanceof Error && /Unknown OID/.test(err.message),
      'Should throw an error when OID is not rsaEncryption'
    );

    done();
  });
});