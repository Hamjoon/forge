let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.encryptPrivateKeyInfo', function(done) {
    // generate a small RSA key pair (fast for tests)
    const {pki, asn1} = node_forge;
    const keypair = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the private key to an ASN.1 RSAPrivateKey object
    const rsaPrivateKeyAsn1 = pki.privateKeyToAsn1(keypair.privateKey);
    // Wrap it in a PKCS#8 PrivateKeyInfo structure
    const privateKeyInfo = pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);

    // Encrypt the PrivateKeyInfo with a known password and algorithm
    const password = 'unit-test-password';
    const encryptedInfo = pki.encryptPrivateKeyInfo(privateKeyInfo, password, {
      algorithm: 'aes128'   // test the default PBES2 path
    });

    // Verify that the returned object is an ASN.1 SEQUENCE with two children
    assert.strictEqual(encryptedInfo.type, asn1.Type.SEQUENCE);
    assert.strictEqual(encryptedInfo.value.length, 2);

    // Decrypt the EncryptedPrivateKeyInfo back to a PrivateKeyInfo
    const decryptedInfo = pki.decryptPrivateKeyInfo(encryptedInfo, password);

    // The decrypted PrivateKeyInfo should be ASN.1 equivalent to the original
    const originalDer = asn1.toDer(privateKeyInfo).getBytes();
    const decryptedDer = asn1.toDer(decryptedInfo).getBytes();
    assert.strictEqual(decryptedDer, originalDer, 'Decrypted PrivateKeyInfo does not match original');

    // Additionally, ensure that the decrypted PrivateKeyInfo can be turned back into a usable key
    // `pki.privateKeyFromAsn1` can directly handle a PrivateKeyInfo ASN.1 object,
    // so we don't need a separate `privateKeyInfoToAsn1` conversion.
    const recoveredKey = pki.privateKeyFromAsn1(decryptedInfo);
    assert.strictEqual(recoveredKey.n.toString(16), keypair.privateKey.n.toString(16), 'Recovered key modulus differs');
    assert.strictEqual(recoveredKey.e.toString(16), keypair.privateKey.e.toString(16), 'Recovered key exponent differs');

    done();
  });
});