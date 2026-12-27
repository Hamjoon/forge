let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.publicKeyFromAsn1', function () {
    // generate a small RSA key pair (synchronous)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // Convert the public key to an ASN.1 SubjectPublicKeyInfo object
    const spkiAsn1 = forge.pki.publicKeyToAsn1(publicKey);

    // Parse it back using publicKeyFromAsn1 and verify modulus & exponent
    const parsedKey = forge.pki.publicKeyFromAsn1(spkiAsn1);
    assert.strictEqual(
      parsedKey.n.toString(16),
      publicKey.n.toString(16),
      'Modulus should be identical after round‑trip'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      publicKey.e.toString(16),
      'Exponent should be identical after round‑trip'
    );

    // Create a malformed ASN.1 object with an unknown OID
    // `forge.util.clone` performs a deep copy of the ASN.1 structure
    const badSpki = forge.util.clone(spkiAsn1);
    // The OID is located at badSpki.value[0].value[0].value (a string)
    badSpki.value[0].value[0].value = '1.2.3.4'; // unknown OID

    // Ensure the function throws the expected error for unknown OID
    assert.throws(
      () => forge.pki.publicKeyFromAsn1(badSpki),
      err => err instanceof Error && /Unknown OID/.test(err.message),
      'Should throw an error for unknown OID'
    );
  });
});