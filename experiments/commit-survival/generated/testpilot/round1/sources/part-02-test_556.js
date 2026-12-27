let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs7.messageFromAsn1', function(done) {
    // Helper to create a self‑signed certificate
    function createSelfSignedCert() {
      const keys = node_forge.pki.rsa.generateKeyPair(512);
      const cert = node_forge.pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = '01';
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      const attrs = [{ name: 'commonName', value: 'example.org' }];
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.sign(keys.privateKey, node_forge.md.sha256.create());
      return { cert, privateKey: keys.privateKey };
    }

    // 1. Build a valid SignedData PKCS#7 message and round‑trip it
    const { cert, privateKey } = createSelfSignedCert();
    const signed = node_forge.pkcs7.createSignedData();
    signed.content = node_forge.util.createBuffer('Hello, world!');
    signed.addSigner({
      key: privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256
    });
    signed.sign();

    // Convert to ASN.1 and back using messageFromAsn1
    const asn1Obj = signed.toAsn1();
    const parsed = node_forge.pkcs7.messageFromAsn1(asn1Obj);
    // The parsed object should be a SignedData instance (has a sign method)
    assert.ok(parsed, 'Parsed object should be truthy');
    assert.strictEqual(typeof parsed.sign, 'function', 'Parsed object should have a sign method (SignedData)');

    // 2. Verify that an unsupported content type throws the expected error
    const unknownOid = '1.2.3.4.5';
    const fakeContentInfo = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // contentType OBJECT IDENTIFIER
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OID,
          false,
          node_forge.asn1.oidToDer(unknownOid).getBytes()
        ),
        // [0] EXPLICIT OPTIONAL content (empty for this test)
        node_forge.asn1.create(
          node_forge.asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          []
        )
      ]
    );

    assert.throws(
      () => node_forge.pkcs7.messageFromAsn1(fakeContentInfo),
      err => err instanceof Error &&
             /ContentType with OID/.test(err.message),
      'Should throw an error for unsupported content type OID'
    );

    done();
  });
});