let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.publicKeyToRSAPublicKey', function(done) {
    // Generate a small RSA key pair (fast for testing)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // Convert the public key to an ASN.1 RSAPublicKey structure
    const asn1Obj = forge.pki.publicKeyToRSAPublicKey(publicKey);

    // Verify the top‑level ASN.1 structure
    // NOTE: the property is `tagClass`, not `class`
    assert.strictEqual(asn1Obj.tagClass, forge.asn1.Class.UNIVERSAL);
    assert.strictEqual(asn1Obj.type, forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.constructed, true);
    assert.strictEqual(asn1Obj.value.length, 2);

    // Verify the modulus (n) component
    const modulusBytes = asn1Obj.value[0].value; // binary string
    const modulusHex = forge.util.bytesToHex(modulusBytes);
    const modulusBN = new forge.jsbn.BigInteger(modulusHex, 16);
    assert(modulusBN.equals(publicKey.n), 'Modulus does not match');

    // Verify the exponent (e) component
    const exponentBytes = asn1Obj.value[1].value; // binary string
    const exponentHex = forge.util.bytesToHex(exponentBytes);
    const exponentBN = new forge.jsbn.BigInteger(exponentHex, 16);
    assert(exponentBN.equals(publicKey.e), 'Exponent does not match');

    done();
  });
});