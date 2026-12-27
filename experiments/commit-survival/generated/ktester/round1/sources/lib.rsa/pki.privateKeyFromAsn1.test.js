const assert = require('assert');
const forge = require('node-forge');

describe('pki.privateKeyFromAsn1', function () {
  let keypair; // will hold a generated RSA key-pair

  // Generate a small RSA key-pair once for all tests (speed vs security)
  before(function () {
    // generateKeyPair without callback returns the keys synchronously
    // use 512 bits to keep the test fast while still exercising all fields
    keypair = forge.pki.rsa.generateKeyPair(512);
    assert(keypair && keypair.privateKey && keypair.publicKey, 'Key pair generation failed');
  });

  after(function () {
    // Clean up the reference (not strictly necessary)
    keypair = null;
  });

  it('should round‑trip a plain RSAPrivateKey ASN.1 object', function () {
    // Convert the private key to an ASN.1 RSAPrivateKey structure
    const asn1Priv = forge.pki.privateKeyToAsn1(keypair.privateKey);
    // Convert it back to a Forge private key object
    const recovered = forge.pki.privateKeyFromAsn1(asn1Priv);

    // Compare all the BigInteger components (hex string is a convenient comparison)
    const components = ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv'];
    components.forEach(comp => {
      const originalHex = keypair.privateKey[comp].toString(16);
      const recoveredHex = recovered[comp].toString(16);
      assert.strictEqual(recoveredHex, originalHex, `Component ${comp} differs`);
    });
  });

  it('should accept a PrivateKeyInfo wrapper around RSAPrivateKey', function () {
    // First create the plain RSAPrivateKey ASN.1 object
    const asn1Priv = forge.pki.privateKeyToAsn1(keypair.privateKey);
    // Wrap it in a PrivateKeyInfo structure
    const wrapped = forge.pki.wrapRsaPrivateKey(asn1Priv);
    // Decode using the same function – it should recognise the wrapper
    const recovered = forge.pki.privateKeyFromAsn1(wrapped);

    // Verify the same set of components as before
    const components = ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv'];
    components.forEach(comp => {
      const originalHex = keypair.privateKey[comp].toString(16);
      const recoveredHex = recovered[comp].toString(16);
      assert.strictEqual(recoveredHex, originalHex, `Component ${comp} differs`);
    });
  });

  it('should throw an error for malformed ASN.1 data', function () {
    // Construct a deliberately invalid ASN.1 object (e.g., an empty SEQUENCE)
    const invalidAsn1 = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [] // no children – does not satisfy the PrivateKeyInfo validator
    );

    assert.throws(() => {
      forge.pki.privateKeyFromAsn1(invalidAsn1);
    }, /Cannot read private key/);
  });
});
