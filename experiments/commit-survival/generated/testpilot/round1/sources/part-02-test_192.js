let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.publicKeyToSubjectPublicKeyInfo', function(done) {
    // generate a small RSA key pair (synchronous style using a callback)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);
      const key = keypair.publicKey;

      // Call the function under test
      const spki = node_forge.pki.publicKeyToSubjectPublicKeyInfo(key);

      // Expected inner RSA public key ASN.1 structure
      const expectedRsaPublicKey = node_forge.pki.publicKeyToRSAPublicKey(key);

      // Helper shortcuts
      const asn1 = node_forge.asn1;
      const Type = asn1.Type;

      // Verify top‑level SEQUENCE
      assert.strictEqual(spki.type, Type.SEQUENCE, 'SPKI should be a SEQUENCE');
      assert.ok(Array.isArray(spki.value) && spki.value.length === 2, 'SPKI should have two children');

      // ---- AlgorithmIdentifier ----
      const algId = spki.value[0];
      assert.strictEqual(algId.type, Type.SEQUENCE, 'AlgorithmIdentifier should be a SEQUENCE');
      assert.ok(Array.isArray(algId.value) && algId.value.length === 2, 'AlgorithmIdentifier should have two children');

      // OID node
      const oidNode = algId.value[0];
      assert.strictEqual(oidNode.type, Type.OID, 'First child of AlgorithmIdentifier should be OID');
      const expectedOidBytes = asn1.oidToDer(node_forge.pki.oids.rsaEncryption).getBytes();
      assert.strictEqual(oidNode.value, expectedOidBytes, 'OID should be rsaEncryption');

      // NULL parameters node
      const nullNode = algId.value[1];
      assert.strictEqual(nullNode.type, Type.NULL, 'Second child of AlgorithmIdentifier should be NULL');
      assert.strictEqual(nullNode.value, '', 'NULL node should have empty value');

      // ---- subjectPublicKey BITSTRING ----
      const spkBitString = spki.value[1];
      assert.strictEqual(spkBitString.type, Type.BITSTRING, 'subjectPublicKey should be a BITSTRING');
      assert.ok(Array.isArray(spkBitString.value) && spkBitString.value.length === 1,
        'BITSTRING should contain exactly one ASN.1 element');

      // The BITSTRING should wrap the RSA public key structure
      const innerRsaKey = spkBitString.value[0];
      assert.deepStrictEqual(innerRsaKey, expectedRsaPublicKey,
        'BITSTRING content should match the RSA public key ASN.1 structure');

      done();
    });
  });
});