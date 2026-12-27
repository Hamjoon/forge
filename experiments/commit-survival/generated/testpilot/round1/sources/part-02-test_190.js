let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.wrapRsaPrivateKey', function (done) {
    // generate a small RSA key pair (fast for tests)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      assert.ifError(err);
      const privateKey = keypair.privateKey;

      // Convert the Forge private key to an ASN.1 RSAPrivateKey structure
      const rsaPrivateKeyAsn1 = forge.pki.privateKeyToAsn1(privateKey);

      // Wrap the RSAPrivateKey ASN.1 object in a PKCS#8 PrivateKeyInfo
      const privateKeyInfo = forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);
      assert.ok(privateKeyInfo, 'wrapRsaPrivateKey should return an ASN.1 object');

      // Serialize to PEM
      const pem = forge.pki.privateKeyInfoToPem(privateKeyInfo);

      // ----- Fixed part -----
      // Decode the PEM manually (forge.pki.privateKeyInfoFromPem is not available in this version)
      const pemMessage = forge.pem.decode(pem)[0];               // {type, body, ...}
      const parsedInfo = forge.asn1.fromDer(pemMessage.body);   // ASN.1 PrivateKeyInfo
      // ----- End of fix -----

      assert.ok(parsedInfo, 'parsedInfo should be an ASN.1 object');

      // Extract the inner RSAPrivateKey ASN.1 from the PrivateKeyInfo
      // PrivateKeyInfo ::= SEQUENCE { version, algorithm, privateKey OCTET STRING, ... }
      const privateKeyOctetString = parsedInfo.value[2]; // OCTET STRING node
      const innerRsaPrivAsn1 = forge.asn1.fromDer(privateKeyOctetString.value);
      const recoveredKey = forge.pki.privateKeyFromAsn1(innerRsaPrivAsn1);

      // Verify that the recovered key matches the original key
      assert.ok(recoveredKey.n.equals(privateKey.n), 'Modulus should match');
      assert.ok(recoveredKey.e.equals(privateKey.e), 'Public exponent should match');
      assert.ok(recoveredKey.d.equals(privateKey.d), 'Private exponent should match');

      done();
    });
  });
});