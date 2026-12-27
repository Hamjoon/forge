const assert = require('assert');
const node_forge = require('node-forge');
const asn1 = node_forge.asn1;

describe('pki.certificationRequestToAsn1', function () {
  // objects that will be reused across tests
  let keypair;
  let csr;

  // -------------------------------------------------------------------------
  // Set‑up: create a simple CSR that we can reuse in the test cases.
  // -------------------------------------------------------------------------
  before(function () {
    // generate a small RSA keypair (synchronous call – sufficient for a test)
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create an empty CSR and populate it
    csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keypair.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);

    // sign the CSR – the default digest is SHA‑1, which matches the
    // implementation’s default behaviour.
    csr.sign(keypair.privateKey);
  });

  after(function () {
    // release references (helpful for long test suites)
    keypair = null;
    csr = null;
  });

  // -------------------------------------------------------------------------
  // 1. The function must return a valid ASN.1 SEQUENCE object.
  // -------------------------------------------------------------------------
  it('should return an ASN.1 SEQUENCE object', function () {
    const asn1Obj = node_forge.pki.certificationRequestToAsn1(csr);
    assert.ok(asn1Obj, 'Returned object is falsy');

    // In forge the tag class is stored in `tagClass`, not `class`.
    assert.strictEqual(asn1Obj.type, asn1.Type.SEQUENCE,
      'Top‑level type is not SEQUENCE');
    assert.strictEqual(asn1Obj.tagClass, asn1.Class.UNIVERSAL,
      'Top‑level class is not UNIVERSAL');

    // The sequence must contain exactly three children:
    //   0 – CertificationRequestInfo
    //   1 – AlgorithmIdentifier
    //   2 – signature BITSTRING
    assert.strictEqual(asn1Obj.value.length, 3,
      'Expected three elements in the CertificationRequest SEQUENCE');
  });

  // -------------------------------------------------------------------------
  // 2. The CertificationRequestInfo part must be identical to what
  //    getCertificationRequestInfo() produces.
  // -------------------------------------------------------------------------
  it('must embed the correct CertificationRequestInfo', function () {
    const asn1Obj = node_forge.pki.certificationRequestToAsn1(csr);
    const criFromFunc = asn1Obj.value[0];               // first element
    const criExpected = node_forge.pki.getCertificationRequestInfo(csr);

    // Compare DER encodings – they must be byte‑for‑byte identical.
    const derFromFunc = asn1.toDer(criFromFunc).getBytes();
    const derExpected = asn1.toDer(criExpected).getBytes();
    assert.strictEqual(derFromFunc, derExpected,
      'CertificationRequestInfo DER does not match the expected value');
  });

  // -------------------------------------------------------------------------
  // 3. The AlgorithmIdentifier must contain the correct OID for the
  //    signature algorithm used during signing.
  // -------------------------------------------------------------------------
  it('must contain the correct signature algorithm OID', function () {
    const asn1Obj = node_forge.pki.certificationRequestToAsn1(csr);
    const algId = asn1Obj.value[1]; // SEQUENCE { algorithm OID, parameters }

    // algId.value[0] is the OID node; its `value` field holds the DER bytes.
    const oidBytes = algId.value[0].value;
    const expectedOidBytes = asn1.oidToDer(csr.signatureOid).getBytes();

    assert.strictEqual(oidBytes, expectedOidBytes,
      'Signature algorithm OID does not match the CSR\'s signatureOid');
  });

  // -------------------------------------------------------------------------
  // 4. The signature BITSTRING must be exactly 0x00 || csr.signature.
  // -------------------------------------------------------------------------
  it('must embed the correct signature BITSTRING', function () {
    const asn1Obj = node_forge.pki.certificationRequestToAsn1(csr);
    const signatureBitString = asn1Obj.value[2]; // BITSTRING node

    // According to the implementation the BITSTRING value is:
    //   String.fromCharCode(0x00) + csr.signature
    const expectedValue = String.fromCharCode(0x00) + csr.signature;
    assert.strictEqual(signatureBitString.value, expectedValue,
      'Signature BITSTRING value is not 0x00 || csr.signature');
  });

  // -------------------------------------------------------------------------
  // 5. Round‑trip via PEM should preserve the CSR content.
  // -------------------------------------------------------------------------
  it('should round‑trip through PEM without loss of data', function () {
    // Convert to PEM, then back to a CSR object.
    const pem = node_forge.pki.certificationRequestToPem(csr);
    const parsedCsr = node_forge.pki.certificationRequestFromPem(pem, true);

    // Verify that the parsed CSR still verifies correctly.
    assert.strictEqual(parsedCsr.verify(), true,
      'Parsed CSR does not verify its own signature');

    // Helper to normalise attribute objects (ignore forge‑added metadata).
    const normaliseAttrs = attrs => attrs.map(a => ({
      name: a.name,
      shortName: a.shortName,
      type: a.type,
      value: a.value
    }));

    // Verify that the subject attributes are identical (ignoring extra fields).
    assert.deepStrictEqual(
      normaliseAttrs(parsedCsr.subject.attributes),
      normaliseAttrs(csr.subject.attributes),
      'Subject attributes differ after PEM round‑trip'
    );

    // Verify that the public key matches.
    const originalPubPem = node_forge.pki.publicKeyToPem(csr.publicKey);
    const parsedPubPem = node_forge.pki.publicKeyToPem(parsedCsr.publicKey);
    assert.strictEqual(originalPubPem, parsedPubPem,
      'Public key changed after PEM round‑trip');
  });
});
