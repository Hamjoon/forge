let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.privateKeyFromAsn1', function(done) {
    // Generate a small RSA key pair (synchronous call)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const originalKey = keypair.privateKey;

    // Convert the private key to PKCS#8 ASN.1 structure
    // NOTE: The correct Forge API is `privateKeyInfoToAsn1`, not `privateKeyToPkcs8`.
    const pkcs8Asn1 = node_forge.pki.privateKeyInfoToAsn1(originalKey);

    // Use the function under test to read the key back from ASN.1
    const recoveredKey = node_forge.pki.privateKeyFromAsn1(pkcs8Asn1);

    // Verify that all RSA parameters match
    assert(originalKey.n.equals(recoveredKey.n), 'Modulus n does not match');
    assert(originalKey.e.equals(recoveredKey.e), 'Public exponent e does not match');
    assert(originalKey.d.equals(recoveredKey.d), 'Private exponent d does not match');
    assert(originalKey.p.equals(recoveredKey.p), 'Prime p does not match');
    assert(originalKey.q.equals(recoveredKey.q), 'Prime q does not match');
    assert(originalKey.dP.equals(recoveredKey.dP), 'Exponent dP does not match');
    assert(originalKey.dQ.equals(recoveredKey.dQ), 'Exponent dQ does not match');
    assert(originalKey.qInv.equals(recoveredKey.qInv), 'Coefficient qInv does not match');

    done();
  });
});