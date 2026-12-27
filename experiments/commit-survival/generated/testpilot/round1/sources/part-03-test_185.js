let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.privateKeyFromAsn1', function(done) {
    // Generate a small RSA key pair for testing (fast)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const originalPriv = keypair.privateKey;

    // Convert the private key to an ASN.1 RSAPrivateKey structure
    const asn1Priv = node_forge.pki.privateKeyToAsn1(originalPriv);

    // Parse the ASN.1 back into a Forge private key object
    const parsedPriv = node_forge.pki.privateKeyFromAsn1(asn1Priv);

    // Helper to compare big integers as hex strings
    const compareBigInt = (a, b, name) => {
      assert.strictEqual(
        a.toString(16),
        b.toString(16),
        `${name} does not match`
      );
    };

    // Verify that all key components match
    compareBigInt(parsedPriv.n, originalPriv.n, 'modulus (n)');
    compareBigInt(parsedPriv.e, originalPriv.e, 'public exponent (e)');
    compareBigInt(parsedPriv.d, originalPriv.d, 'private exponent (d)');
    compareBigInt(parsedPriv.p, originalPriv.p, 'prime1 (p)');
    compareBigInt(parsedPriv.q, originalPriv.q, 'prime2 (q)');
    compareBigInt(parsedPriv.dP, originalPriv.dP, 'exponent1 (dP)');
    compareBigInt(parsedPriv.dQ, originalPriv.dQ, 'exponent2 (dQ)');
    compareBigInt(parsedPriv.qInv, originalPriv.qInv, 'coefficient (qInv)');

    done();
  });
});