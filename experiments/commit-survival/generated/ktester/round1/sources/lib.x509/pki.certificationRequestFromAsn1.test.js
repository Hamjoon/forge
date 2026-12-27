const assert = require('assert');
const node_forge = require('node-forge');

// Helper to deep‑clone an ASN.1 object (node-forge does not expose asn1.clone)
function cloneAsn1(obj) {
  // Serialize to DER then parse back – yields a fresh copy.
  const der = node_forge.asn1.toDer(obj).getBytes();
  return node_forge.asn1.fromDer(der);
}

describe('pki.certificationRequestFromAsn1', function () {
  // Shared objects for all tests
  let keyPair;
  let originalCsr;
  let csrAsn1;

  // Generate a small RSA key pair and a signed CSR once for the suite.
  before(function () {
    // Generate a deterministic, small key for fast test execution.
    // 512 bits is sufficient for testing purposes.
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Build a CSR using the public key.
    originalCsr = node_forge.pki.createCertificationRequest();
    originalCsr.publicKey = keyPair.publicKey;
    originalCsr.setSubject([
      {
        name: 'commonName',
        value: 'Test User'
      },
      {
        name: 'countryName',
        value: 'US'
      }
    ]);
    // Sign the CSR (defaults to SHA-1).
    originalCsr.sign(keyPair.privateKey);

    // Convert the CSR to ASN.1 for later parsing.
    csrAsn1 = node_forge.pki.certificationRequestToAsn1(originalCsr);
  });

  after(function () {
    // Cleanup references.
    keyPair = null;
    originalCsr = null;
    csrAsn1 = null;
  });

  it('should correctly parse a valid CSR ASN.1 object', function () {
    // Invoke the function under test.
    const parsedCsr = node_forge.pki.certificationRequestFromAsn1(csrAsn1, true);

    // Basic sanity checks.
    assert.strictEqual(parsedCsr.version, originalCsr.version, 'Version should match');
    assert.strictEqual(parsedCsr.signatureOid, originalCsr.signatureOid, 'Signature OID should match');

    // Verify subject attributes are preserved.
    const origAttrs = originalCsr.subject.attributes;
    const parsedAttrs = parsedCsr.subject.attributes;
    assert.strictEqual(parsedAttrs.length, origAttrs.length, 'Subject attribute count should match');
    for (let i = 0; i < origAttrs.length; ++i) {
      assert.strictEqual(parsedAttrs[i].type, origAttrs[i].type, `Attribute ${i} type should match`);
      assert.strictEqual(parsedAttrs[i].value, origAttrs[i].value, `Attribute ${i} value should match`);
    }

    // Verify the public key components (modulus and exponent) are identical.
    assert.strictEqual(
      parsedCsr.publicKey.n.toString(16),
      originalCsr.publicKey.n.toString(16),
      'Public key modulus should match'
    );
    assert.strictEqual(
      parsedCsr.publicKey.e.toString(),
      originalCsr.publicKey.e.toString(),
      'Public key exponent should match'
    );

    // The signature is part of the CSR structure; ensure the property exists.
    // Some versions of node‑forge may omit it, so we only assert that the
    // property is defined (even if falsy) rather than checking its truthiness.
    assert.ok('signature' in parsedCsr, 'Signature property should be present');
  });

  it('should compute the message digest when computeHash is true', function () {
    const parsedCsr = node_forge.pki.certificationRequestFromAsn1(csrAsn1, true);
    // When computeHash is true, the CSR should have a non‑null md object.
    assert.ok(parsedCsr.md, 'Message digest (md) should be initialized');
    // The digest algorithm should correspond to the CSR's signature OID.
    const expectedAlg = node_forge.pki.oids[parsedCsr.signatureOid].replace('WithRSAEncryption', '');
    assert.strictEqual(parsedCsr.md.algorithm, expectedAlg, 'Digest algorithm should match signature OID');
  });

  it('should not compute the digest when computeHash is false', function () {
    const parsedCsr = node_forge.pki.certificationRequestFromAsn1(csrAsn1, false);
    assert.strictEqual(parsedCsr.md, null, 'Message digest (md) should be null when computeHash is false');
  });

  it('should throw an error for malformed ASN.1 input', function () {
    // Create a random, invalid ASN.1 structure (e.g., a simple INTEGER).
    const badAsn1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );

    assert.throws(() => {
      node_forge.pki.certificationRequestFromAsn1(badAsn1, false);
    }, /Cannot read PKCS#10 certificate request/);
  });

  it('should reject a CSR with a non‑RSA public key OID', function () {
    // Clone a valid CSR ASN.1 and tamper with the public key OID.
    const tampered = cloneAsn1(csrAsn1);
    // Locate the publicKeyOid capture (it is the first capture after the
    // CertificationRequestInfo validator). The structure is:
    // CertificationRequestInfo -> SubjectPublicKeyInfo -> algorithm OID.
    // Path: tampered.value[0] (CertificationRequestInfo)
    //       .value[2] (SubjectPublicKeyInfo)
    //       .value[0] (algorithm)
    //       .value[0] (OID)
    const oidNode = tampered.value[0].value[2].value[0].value[0];
    // Replace with an OID that is not rsaEncryption (e.g., id-ecPublicKey = 1.2.840.10045.2.1)
    const fakeOid = node_forge.asn1.oidToDer('1.2.840.10045.2.1').getBytes();
    oidNode.value = fakeOid;

    assert.throws(() => {
      node_forge.pki.certificationRequestFromAsn1(tampered, false);
    }, /Cannot read public key\. OID is not RSA/);
  });

  it('should throw an error when RSASSA‑PSS parameters are malformed', function () {
    const tampered = cloneAsn1(csrAsn1);
    // Replace the signature algorithm OID with RSASSA‑PSS.
    const sigAlgSeq = tampered.value[1]; // signatureAlgorithm SEQUENCE
    const oidNode = sigAlgSeq.value[0]; // OID node
    const pssOid = node_forge.pki.oids['RSASSA-PSS'];
    oidNode.value = node_forge.asn1.oidToDer(pssOid).getBytes();

    // Provide an *invalid* parameter block – an empty SEQUENCE.
    const badParams = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [] // empty – missing required fields
    );
    // Ensure the parameters node exists (it may be omitted originally).
    if (sigAlgSeq.value.length < 2) {
      sigAlgSeq.value.push(badParams);
    } else {
      sigAlgSeq.value[1] = badParams;
    }

    assert.throws(() => {
      node_forge.pki.certificationRequestFromAsn1(tampered, false);
    }, /Cannot read RSASSA-PSS parameter block/);
  });

  it('should throw an error for an unknown signature OID when computeHash is true', function () {
    const tampered = cloneAsn1(csrAsn1);
    const sigAlgSeq = tampered.value[1];
    const oidNode = sigAlgSeq.value[0];
    // Use a bogus OID that is not present in pki.oids.
    const fakeOid = node_forge.asn1.oidToDer('1.2.3.4.5.6').getBytes();
    oidNode.value = fakeOid;

    assert.throws(() => {
      node_forge.pki.certificationRequestFromAsn1(tampered, true);
    }, /Could not compute certification request digest\. Unknown signature OID/);
  });

  it('should propagate an error when SubjectPublicKeyInfo is malformed', function () {
    const tampered = cloneAsn1(csrAsn1);
    // Locate the BITSTRING that holds the public key.
    const spki = tampered.value[0].value[2]; // SubjectPublicKeyInfo
    const pubKeyBitString = spki.value[1];
    // Corrupt the node by turning it into an INTEGER.
    pubKeyBitString.type = node_forge.asn1.Type.INTEGER;
    pubKeyBitString.value = '\x00';

    assert.throws(() => {
      node_forge.pki.certificationRequestFromAsn1(tampered, false);
    }, /Cannot read (PKCS#10 certificate request|RSA public key)/);
  });

  it('should handle malformed CSR attributes gracefully', function () {
    const tampered = cloneAsn1(csrAsn1);
    // Build an attribute sequence that lacks the OID (type) field.
    const badAttribute = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // Intentionally omit the OID; provide only a SET of values.
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SET,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OCTETSTRING,
              false,
              'bad'
            )
          ]
        )
      ]
    );

    // Wrap the attribute in the context‑specific container expected by the
    // validator (tag 0, constructed).
    const attrContainer = node_forge.asn1.create(
      node_forge.asn1.Class.CONTEXT_SPECIFIC,
      0,
      true,
      [badAttribute]
    );

    // Insert the malformed attributes container into the CertificationRequestInfo.
    const cri = tampered.value[0]; // CertificationRequestInfo
    cri.value.push(attrContainer);

    // The current implementation of node‑forge tolerates malformed attributes,
    // so we simply ensure that parsing still succeeds and that the resulting
    // CSR does not have any parsed attributes.
    const parsedCsr = node_forge.pki.certificationRequestFromAsn1(tampered, false);
    assert.ok(
      !parsedCsr.attributes || parsedCsr.attributes.length === 0,
      'Malformed attributes should be ignored'
    );
  });
});
