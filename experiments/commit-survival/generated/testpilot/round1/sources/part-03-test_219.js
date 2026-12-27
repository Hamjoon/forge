let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.getTBSCertificate', function (done) {
    // Generate a small RSA key pair (self‑signed cert only needs a tiny key for testing)
    const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Build a minimal certificate
    const cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.publicKey = keys.publicKey;
    cert.sign(keys.privateKey);

    // Exercise the function under test
    const tbs = node_forge.pki.getTBSCertificate(cert);

    // Basic sanity checks on the returned ASN.1 object
    assert.ok(tbs, 'TBSCertificate should be returned');
    assert.strictEqual(
      tbs.tagClass,
      node_forge.asn1.Class.UNIVERSAL,
      'Tag class should be UNIVERSAL'
    );
    assert.strictEqual(
      tbs.type,
      node_forge.asn1.Type.SEQUENCE,
      'Type should be SEQUENCE'
    );

    // Verify that encoding and then decoding yields the same DER bytes.
    // (node‑forge adds internal helper properties like `original` that are not
    //  preserved after a round‑trip, so a deep object comparison would fail.)
    const der = node_forge.asn1.toDer(tbs).getBytes();
    const parsed = node_forge.asn1.fromDer(der);
    const reEncodedDer = node_forge.asn1.toDer(parsed).getBytes();

    assert.strictEqual(
      reEncodedDer,
      der,
      'Re‑encoded DER should match the original DER representation'
    );

    done();
  });
});