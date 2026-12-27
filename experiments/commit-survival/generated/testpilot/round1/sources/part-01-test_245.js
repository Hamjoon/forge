let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pki.certificationRequestToAsn1', function(done) {
    // generate a small RSA key pair (fast for a unit test)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a certification request (CSR)
    const csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);

    // sign the CSR (this populates signatureOid, signatureParameters, signature)
    csr.sign(keys.privateKey, node_forge.md.sha256.create());

    // invoke the function under test
    const asn1Obj = node_forge.pki.certificationRequestToAsn1(csr);

    // ---- basic ASN.1 structure checks ----
    // top‑level must be a constructed SEQUENCE with three children
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE, 'top level is not a SEQUENCE');
    assert.strictEqual(asn1Obj.constructed, true, 'top level is not constructed');
    assert.strictEqual(asn1Obj.value.length, 3, 'top level does not contain three elements');

    // 1) CertificationRequestInfo (first child) – should be a SEQUENCE
    const cri = asn1Obj.value[0];
    assert.strictEqual(cri.type, node_forge.asn1.Type.SEQUENCE, 'CertificationRequestInfo is not a SEQUENCE');

    // 2) AlgorithmIdentifier (second child) – SEQUENCE of OID + parameters
    const algId = asn1Obj.value[1];
    assert.strictEqual(algId.type, node_forge.asn1.Type.SEQUENCE, 'AlgorithmIdentifier is not a SEQUENCE');
    assert.strictEqual(algId.value.length, 2, 'AlgorithmIdentifier does not have two children');

    const algOid = algId.value[0];
    const algParams = algId.value[1];
    // OID must match csr.signatureOid
    const expectedOidDer = node_forge.asn1.oidToDer(csr.signatureOid).getBytes();
    assert.strictEqual(algOid.type, node_forge.asn1.Type.OID, 'Algorithm OID is not of type OID');
    assert.strictEqual(algOid.value, expectedOidDer, 'Algorithm OID does not match csr.signatureOid');

    // parameters may be NULL or empty; just ensure the node exists
    assert.ok(algParams, 'Algorithm parameters missing');

    // 3) Signature BITSTRING (third child)
    const sigBitString = asn1Obj.value[2];
    assert.strictEqual(sigBitString.type, node_forge.asn1.Type.BITSTRING, 'Signature is not a BITSTRING');
    // BITSTRING value is a string: first byte is the unused bits count (0x00), rest is the signature
    const sigBytes = sigBitString.value;
    assert.strictEqual(sigBytes.charCodeAt(0), 0x00, 'Signature BITSTRING does not start with 0x00');
    const extractedSignature = sigBytes.slice(1);
    assert.strictEqual(extractedSignature, csr.signature, 'Signature bytes do not match csr.signature');

    // ---- optional DER round‑trip sanity check ----
    // Encode the ASN.1 we built and compare with the DER produced by the library’s own helper
    const derFromFunc = node_forge.asn1.toDer(asn1Obj).getBytes();
    const derFromHelper = node_forge.asn1.toDer(node_forge.pki.certificationRequestToAsn1(csr)).getBytes();
    assert.strictEqual(derFromFunc, derFromHelper, 'DER encoding mismatch on round‑trip');

    done();
  });
});