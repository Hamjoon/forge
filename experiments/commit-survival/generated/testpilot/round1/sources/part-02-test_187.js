let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.wrapRsaPrivateKey', function(done) {
    // generate a small RSA key pair (synchronous callback style)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      // Convert the private key to an RSAPrivateKey ASN.1 object
      const rsaPrivAsn1 = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
      // Wrap it in a PKCS#8 PrivateKeyInfo structure
      const pkInfo = node_forge.pki.wrapRsaPrivateKey(rsaPrivAsn1);

      // ---- Basic structural checks ----
      // PrivateKeyInfo must be a constructed SEQUENCE
      assert.strictEqual(pkInfo.tagClass, node_forge.asn1.Class.UNIVERSAL);
      assert.strictEqual(pkInfo.type, node_forge.asn1.Type.SEQUENCE);
      assert.strictEqual(pkInfo.constructed, true);
      // It should have exactly three children: version, algorithm, privateKey
      assert.strictEqual(pkInfo.value.length, 3);

      // ---- Version (INTEGER 0) ----
      const version = pkInfo.value[0];
      assert.strictEqual(version.type, node_forge.asn1.Type.INTEGER);
      const expectedVersionBytes = node_forge.asn1.integerToDer(0).getBytes();
      assert.strictEqual(version.value, expectedVersionBytes);

      // ---- AlgorithmIdentifier ----
      const algId = pkInfo.value[1];
      assert.strictEqual(algId.type, node_forge.asn1.Type.SEQUENCE);
      assert.strictEqual(algId.value.length, 2);
      const oidNode = algId.value[0];
      const nullNode = algId.value[1];
      // OID must be rsaEncryption
      const rsaEncOid = node_forge.pki.oids.rsaEncryption;
      const expectedOidBytes = node_forge.asn1.oidToDer(rsaEncOid).getBytes();
      assert.strictEqual(oidNode.type, node_forge.asn1.Type.OID);
      assert.strictEqual(oidNode.value, expectedOidBytes);
      // NULL parameters
      assert.strictEqual(nullNode.type, node_forge.asn1.Type.NULL);
      assert.strictEqual(nullNode.value, '');

      // ---- PrivateKey OCTET STRING ----
      const privKeyOctet = pkInfo.value[2];
      assert.strictEqual(privKeyOctet.type, node_forge.asn1.Type.OCTETSTRING);
      const expectedPrivKeyBytes = node_forge.asn1.toDer(rsaPrivAsn1).getBytes();
      assert.strictEqual(privKeyOctet.value, expectedPrivKeyBytes);

      done();
    });
  });
});