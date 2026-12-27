const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.getCertificationRequestInfo', function () {
  let keypair;
  let csr;

  // Generate a small RSA key pair and a CSR once for all tests.
  before(function () {
    // 512‑bit keys are sufficient for unit‑test speed and are supported by forge.
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Create an empty CSR, populate it and sign it.
    csr = node_forge.pki.createCertificationRequest();
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    csr.publicKey = keypair.publicKey;
    csr.sign(keypair.privateKey);
  });

  after(function () {
    // Cleanup references.
    keypair = null;
    csr = null;
  });

  it('should return a valid ASN.1 CertificationRequestInfo structure', function () {
    const cri = node_forge.pki.getCertificationRequestInfo(csr);
    // The returned object must be an ASN.1 SEQUENCE.
    assert.strictEqual(cri.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(cri.class, node_forge.asn1.Class.UNIVERSAL);
    assert.ok(Array.isArray(cri.value), 'SEQUENCE value should be an array');

    // Expected layout: [ version INTEGER, subject SEQUENCE, publicKeyInfo SEQUENCE, attributes SET ]
    const [version, subject, publicKeyInfo, attributes] = cri.value;

    // 1. version – INTEGER 0 (v1)
    assert.strictEqual(version.type, node_forge.asn1.Type.INTEGER);
    // In forge the INTEGER value is a single‑byte string; compare its char code.
    assert.strictEqual(version.value.charCodeAt(0), csr.version);

    // 2. subject – should be a SEQUENCE (RDNSequence)
    assert.strictEqual(subject.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(subject.class, node_forge.asn1.Class.UNIVERSAL);

    // 3. publicKeyInfo – SEQUENCE containing algorithm OID and BITSTRING
    assert.strictEqual(publicKeyInfo.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(publicKeyInfo.value.length, 2, 'PublicKeyInfo must have two children');

    const [algo, keyBitString] = publicKeyInfo.value;
    // algorithm identifier OID must be rsaEncryption
    assert.strictEqual(algo.type, node_forge.asn1.Type.SEQUENCE);
    const algoOid = algo.value[0];
    assert.strictEqual(algoOid.type, node_forge.asn1.Type.OID);
    const rsaEncOid = node_forge.pki.oids.rsaEncryption;
    assert.strictEqual(node_forge.asn1.derToOid(algoOid.value), rsaEncOid);

    // keyBitString must be a BITSTRING
    assert.strictEqual(keyBitString.type, node_forge.asn1.Type.BITSTRING);

    // 4. attributes – context‑specific [0] container (may be empty)
    // The attributes container is optional; when present it must be context‑specific tag 0.
    if (attributes) {
      assert.strictEqual(attributes.tagClass, node_forge.asn1.Class.CONTEXT_SPECIFIC);
      assert.strictEqual(attributes.type, 0);
    }
  });

  it('should throw when called with a non‑CSR object', function () {
    assert.throws(() => {
      node_forge.pki.getCertificationRequestInfo(null);
    }, /Cannot read properties/);
  });
});
