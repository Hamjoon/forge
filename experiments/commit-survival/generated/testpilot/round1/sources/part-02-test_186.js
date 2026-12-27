let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.wrapRsaPrivateKey', function(done) {
    // Generate a small RSA key pair (synchronous for test speed)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    // Convert the private key to its PKCS#1 ASN.1 representation
    const rsaAsn1 = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    // Wrap the PKCS#1 key into a PKCS#8 PrivateKeyInfo structure
    const wrapped = node_forge.pki.wrapRsaPrivateKey(rsaAsn1);
    // Encode to DER for inspection
    const derBytes = node_forge.asn1.toDer(wrapped).getBytes();

    // Decode the DER back to ASN.1 to verify its structure
    const decoded = node_forge.asn1.fromDer(derBytes);
    // The outer structure must be a SEQUENCE with three children
    assert.strictEqual(decoded.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(decoded.value.length, 3);

    // 1. version INTEGER must be 0
    const version = decoded.value[0];
    assert.strictEqual(version.type, node_forge.asn1.Type.INTEGER);
    assert.strictEqual(
      node_forge.util.bytesToHex(version.value),
      node_forge.util.bytesToHex(node_forge.asn1.integerToDer(0).getBytes())
    );

    // 2. privateKeyAlgorithm SEQUENCE must contain the RSA OID
    const algSeq = decoded.value[1];
    assert.strictEqual(algSeq.type, node_forge.asn1.Type.SEQUENCE);
    const oidNode = algSeq.value[0];
    assert.strictEqual(oidNode.type, node_forge.asn1.Type.OID);
    // Compare the raw OID bytes with the DER encoding of the RSA OID
    const expectedOidDer = node_forge.asn1.oidToDer(node_forge.pki.oids.rsaEncryption).getBytes();
    assert.strictEqual(oidNode.value, expectedOidDer);
    // The second element of algSeq should be NULL
    const nullNode = algSeq.value[1];
    assert.strictEqual(nullNode.type, node_forge.asn1.Type.NULL);
    assert.strictEqual(nullNode.value, '');

    // 3. PrivateKey OCTET STRING must contain the original RSA PKCS#1 DER
    const octetStr = decoded.value[2];
    assert.strictEqual(octetStr.type, node_forge.asn1.Type.OCTETSTRING);
    // Decode the inner OCTET STRING to get the original RSA ASN.1
    const inner = node_forge.asn1.fromDer(octetStr.value);
    // Compare the DER of the inner structure with the original RSA ASN.1 DER
    const originalDer = node_forge.asn1.toDer(rsaAsn1).getBytes();
    const innerDer = node_forge.asn1.toDer(inner).getBytes();
    assert.strictEqual(innerDer, originalDer);

    done();
  });
});