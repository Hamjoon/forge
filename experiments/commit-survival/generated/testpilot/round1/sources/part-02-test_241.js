let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pki.certificateToAsn1', function(done) {
    // Generate a small RSA key pair (synchronous)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a minimal self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 1000);
    cert.validity.notAfter  = new Date(now.getTime() + 60 * 60 * 1000);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // Ensure the certificate has the expected signature fields
    assert.ok(cert.signatureOid, 'certificate should have a signatureOid');
    assert.ok(cert.signature,   'certificate should have a signature');

    // Convert the certificate to ASN.1
    const asn1 = node_forge.pki.certificateToAsn1(cert);

    // Top‑level must be a SEQUENCE with three children
    assert.strictEqual(asn1.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1.tagClass, node_forge.asn1.Class.UNIVERSAL);
    assert.strictEqual(asn1.value.length, 3, 'certificate ASN.1 should have 3 elements');

    // 1️⃣ TBSCertificate (SEQUENCE)
    const tbs = asn1.value[0];
    assert.strictEqual(tbs.type, node_forge.asn1.Type.SEQUENCE);

    // 2️⃣ AlgorithmIdentifier (SEQUENCE)
    const algId = asn1.value[1];
    assert.strictEqual(algId.type, node_forge.asn1.Type.SEQUENCE);
    //   – algorithm OID
    const algOid = algId.value[0];
    const expectedOidDer = node_forge.asn1.oidToDer(cert.signatureOid).getBytes();
    assert.strictEqual(algOid.type, node_forge.asn1.Type.OID);
    assert.strictEqual(algOid.value, expectedOidDer);
    //   – parameters (may be NULL or absent; we just ensure the element exists)
    assert.ok(algId.value[1] !== undefined, 'algorithm parameters should be present');

    // 3️⃣ SignatureValue (BITSTRING)
    const sig = asn1.value[2];
    assert.strictEqual(sig.type, node_forge.asn1.Type.BITSTRING);
    // first byte is the number of unused bits (should be 0)
    assert.strictEqual(sig.value.charCodeAt(0), 0x00);
    // the remaining bytes must match the certificate's raw signature
    assert.strictEqual(sig.value.slice(1), cert.signature);

    done();
  });
});