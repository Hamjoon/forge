const assert = require('assert');
const forge = require('node-forge');
const pki = forge.pki;

describe('pki.privateKeyFromAsn1', function () {
  let keypair; // will hold a generated RSA key‑pair

  // Generate a small (512‑bit) RSA key‑pair once for all tests.
  before(function () {
    // generateKeyPair is synchronous when no callback is supplied.
    keypair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    // sanity check – the generated object must contain the expected fields
    assert(
      keypair.privateKey && keypair.privateKey.n && keypair.privateKey.e,
      'Failed to generate RSA key pair'
    );
  });

  it('should correctly parse a PrivateKeyInfo ASN.1 structure', function () {
    // Convert the private key to a PrivateKeyInfo ASN.1 object.
    const asn1PrivInfo = pki.privateKeyToAsn1(keypair.privateKey);

    // Use the focal function to read the ASN.1 back into a key object.
    const parsedKey = pki.privateKeyFromAsn1(asn1PrivInfo);

    // Verify that all key components match the original.
    assert(parsedKey.n.equals(keypair.privateKey.n), 'Modulus (n) does not match');
    assert(parsedKey.e.equals(keypair.privateKey.e), 'Public exponent (e) does not match');
    assert(parsedKey.d.equals(keypair.privateKey.d), 'Private exponent (d) does not match');
    assert(parsedKey.p.equals(keypair.privateKey.p), 'Prime p does not match');
    assert(parsedKey.q.equals(keypair.privateKey.q), 'Prime q does not match');
    assert(parsedKey.dP.equals(keypair.privateKey.dP), 'dP does not match');
    assert(parsedKey.dQ.equals(keypair.privateKey.dQ), 'dQ does not match');
    assert(parsedKey.qInv.equals(keypair.privateKey.qInv), 'qInv does not match');
  });

  it('should correctly parse a raw RSAPrivateKey ASN.1 structure', function () {
    // Convert the private key to a raw RSAPrivateKey ASN.1 object.
    const asn1RsaPriv = pki.privateKeyToRSAPrivateKey(keypair.privateKey);

    // The focal function should also accept this format.
    const parsedKey = pki.privateKeyFromAsn1(asn1RsaPriv);

    // Verify the components again.
    assert(parsedKey.n.equals(keypair.privateKey.n), 'Modulus (n) does not match');
    assert(parsedKey.e.equals(keypair.privateKey.e), 'Public exponent (e) does not match');
    assert(parsedKey.d.equals(keypair.privateKey.d), 'Private exponent (d) does not match');
    assert(parsedKey.p.equals(keypair.privateKey.p), 'Prime p does not match');
    assert(parsedKey.q.equals(keypair.privateKey.q), 'Prime q does not match');
    assert(parsedKey.dP.equals(keypair.privateKey.dP), 'dP does not match');
    assert(parsedKey.dQ.equals(keypair.privateKey.dQ), 'dQ does not match');
    assert(parsedKey.qInv.equals(keypair.privateKey.qInv), 'qInv does not match');
  });

  it('should throw an error when given an invalid ASN.1 object', function () {
    // Build a deliberately malformed ASN.1 object (just an INTEGER).
    const badAsn1 = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.INTEGER,
      false,
      forge.util.hexToBytes('01')
    );

    assert.throws(
      () => pki.privateKeyFromAsn1(badAsn1),
      /Cannot read private key/,
      'Expected an error for invalid ASN.1 structure'
    );
  });
});
