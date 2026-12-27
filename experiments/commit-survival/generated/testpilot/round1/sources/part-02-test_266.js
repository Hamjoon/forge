let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.ed25519.publicKeyFromAsn1', function (done) {
    // Generate an Ed25519 key pair (publicKey is a Uint8Array)
    const keyPair = forge.pki.ed25519.generateKeyPair();
    const publicKey = keyPair.publicKey;

    // Encode the public key as a SubjectPublicKeyInfo ASN.1 object.
    // The generic `publicKeyToAsn1` works for Ed25519 keys.
    const spkiAsn1 = forge.pki.publicKeyToAsn1(publicKey);

    // Decode the ASN.1 back to a native Buffer using the function under test.
    const decoded = forge.pki.ed25519.publicKeyFromAsn1(spkiAsn1);

    // Convert the original public key to a Buffer for comparison.
    const expected = Buffer.isBuffer(publicKey)
      ? publicKey
      : Buffer.from(publicKey);

    // Verify that the result is a Buffer and matches the original key bytes.
    assert(decoded instanceof Buffer, 'Result should be a Buffer');
    assert.deepStrictEqual(decoded, expected, 'Decoded public key does not match the original');

    done();
  });
});