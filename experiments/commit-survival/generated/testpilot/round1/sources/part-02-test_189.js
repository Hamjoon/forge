let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.wrapRsaPrivateKey', function(done) {
    // generate a small RSA key pair (fast for tests)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      assert.ifError(err);
      const privateKey = keypair.privateKey;

      // Convert the Forge private key to an ASN.1 RSAPrivateKey structure
      const rsaPrivateKeyAsn1 = node_forge.pki.privateKeyToAsn1(privateKey);

      // Wrap the RSAPrivateKey ASN.1 object in a PKCS#8 PrivateKeyInfo
      const privateKeyInfo = node_forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);
      assert.ok(privateKeyInfo, 'wrapRsaPrivateKey should return an ASN.1 object');

      // Serialize to PEM and parse back to ensure the wrapper is correct
      const pem = node_forge.pki.privateKeyInfoToPem(privateKeyInfo);
      const parsedInfo = node_forge.pki.privateKeyInfoFromPem(pem);
      assert.ok(parsedInfo, 'privateKeyInfoFromPem should return an ASN.1 object');

      // Extract the inner RSAPrivateKey ASN.1 from the PrivateKeyInfo
      // PrivateKeyInfo ::= SEQUENCE { version, algorithm, privateKey OCTET STRING, ... }
      const privateKeyOctetString = parsedInfo.value[2];
      const innerRsaPrivAsn1 = node_forge.asn1.fromDer(privateKeyOctetString.value);
      const recoveredKey = node_forge.pki.privateKeyFromAsn1(innerRsaPrivAsn1);

      // Verify that the recovered key matches the original key
      assert.ok(recoveredKey.n.equals(privateKey.n), 'Modulus should match');
      assert.ok(recoveredKey.e.equals(privateKey.e), 'Public exponent should match');
      assert.ok(recoveredKey.d.equals(privateKey.d), 'Private exponent should match');

      done();
    });
  });
});