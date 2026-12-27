const assert = require('assert');
const forge = require('node-forge');
const pki = require('node-forge/lib/x509'); // pki is exported as forge.pki
const oids = pki.oids;

/**
 * Helper to generate a small RSA keypair synchronously.
 */
function generateKeypair() {
  // 512‑bit keys are fast and sufficient for unit tests.
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

/**
 * Helper to locate a child element inside an ASN.1 structure safely.
 */
function findAsn1Child(parent, index) {
  assert(parent && Array.isArray(parent.value), 'parent must be a SEQUENCE');
  assert(parent.value.length > index, `child index ${index} out of range`);
  return parent.value[index];
}

/**
 * Convert a Date to the ASN.1 type used for the “notBefore”/“notAfter”
 * fields of a certificate.
 */
function getValidityTypes(certAsn1) {
  // certAsn1 -> Certificate (SEQUENCE)
  const tbs = findAsn1Child(certAsn1, 0);          // TBSCertificate
  const validity = findAsn1Child(tbs, 4);         // Validity SEQUENCE
  const notBefore = findAsn1Child(validity, 0);
  const notAfter  = findAsn1Child(validity, 1);
  return {notBeforeType: notBefore.type, notAfterType: notAfter.type};
}

/**
 * -------------------------------------------------------------------------
 * 1. _getAttribute – exercised via the public getField / getAttribute APIs.
 * -------------------------------------------------------------------------
 */
describe('_getAttribute via public getters', function () {
  it('retrieves an attribute by short name, name and OID', function () {
    const cert = pki.createCertificate();
    const attrs = [{
      shortName: 'CN',
      value: 'Test Subject'
    }, {
      type: oids['countryName'],
      value: 'US'
    }];
    // add fields – this triggers _fillMissingFields and later _getAttribute
    cert.subject.addField(attrs[0]);
    cert.subject.addField(attrs[1]);

    // by short name
    const cnAttr = cert.subject.getField('CN');
    assert(cnAttr, 'CN attribute should be found');
    assert.strictEqual(cnAttr.value, 'Test Subject');
    assert.strictEqual(cnAttr.name, 'commonName');

    // by full name
    const cAttr = cert.subject.getField({name: 'countryName'});
    assert(cAttr, 'countryName attribute should be found');
    assert.strictEqual(cAttr.value, 'US');
    assert.strictEqual(cAttr.shortName, 'C');

    // by OID
    const oidAttr = cert.subject.getField({type: oids['countryName']});
    assert(oidAttr, 'attribute by OID should be found');
    assert.strictEqual(oidAttr.value, 'US');
  });
});

/**
 * -------------------------------------------------------------------------
 * 2. _fillMissingFields – exercised via addField / addAttribute.
 * -------------------------------------------------------------------------
 */
describe('_fillMissingFields behaviour', function () {
  it('populates missing name, type and shortName when only shortName is given', function () {
    const cert = pki.createCertificate();
    const attr = {shortName: 'OU', value: 'Engineering'};
    cert.issuer.addField(attr); // triggers _fillMissingFields

    const stored = cert.issuer.attributes[0];
    assert.strictEqual(stored.shortName, 'OU');
    assert.strictEqual(stored.name, 'organizationalUnitName');
    assert.strictEqual(stored.type, oids['organizationalUnitName']);
  });

  it('populates missing name, shortName when only OID is given', function () {
    const csr = pki.createCertificationRequest();
    const attr = {type: oids['emailAddress'], value: 'alice@example.com'};
    csr.addAttribute(attr); // triggers _fillMissingFields

    const stored = csr.attributes[0];
    assert.strictEqual(stored.type, oids['emailAddress']);
    assert.strictEqual(stored.name, 'emailAddress');
    assert.strictEqual(stored.shortName, 'E');
  });
});

/**
 * -------------------------------------------------------------------------
 * 3. _fillMissingExtensionFields – exercised via setExtensions().
 * -------------------------------------------------------------------------
 */
describe('_fillMissingExtensionFields via setExtensions', function () {
  it('creates a keyUsage extension from minimal input', function () {
    const cert = pki.createCertificate();
    const ext = {
      name: 'keyUsage',
      digitalSignature: true,
      keyCertSign: true,
      critical: true
    };
    cert.setExtensions([ext]);

    const stored = cert.extensions[0];
    assert.strictEqual(stored.name, 'keyUsage');
    assert.strictEqual(stored.id, oids['keyUsage']);
    assert.strictEqual(stored.critical, true);
    // the bit string should have the correct bits set
    const bitString = stored.value; // ASN.1 BITSTRING
    assert(bitString, 'value must be a BITSTRING ASN.1 object');
    // first byte = unused bits, second byte = flag bits
    const flags = bitString.value.charCodeAt(1);
    // digitalSignature = 0x80, keyCertSign = 0x04
    assert.strictEqual(flags & 0x80, 0x80);
    assert.strictEqual(flags & 0x04, 0x04);
  });

  it('creates a basicConstraints extension with cA flag and pathLen', function () {
    const cert = pki.createCertificate();
    const ext = {
      name: 'basicConstraints',
      cA: true,
      pathLenConstraint: 2
    };
    cert.setExtensions([ext]);

    const stored = cert.extensions[0];
    assert.strictEqual(stored.id, oids['basicConstraints']);
    assert(stored.value, 'value must be a SEQUENCE ASN.1 object');
    // value SEQUENCE should contain a BOOLEAN and an INTEGER
    const seqVals = stored.value.value;
    // first element is BOOLEAN cA
    assert.strictEqual(seqVals[0].type, forge.asn1.Type.BOOLEAN);
    // second element is INTEGER pathLenConstraint
    assert.strictEqual(seqVals[1].type, forge.asn1.Type.INTEGER);
    // decode integer
    const decoded = forge.asn1.derToInteger(seqVals[1].value);
    assert.strictEqual(decoded, 2);
  });
});

/**
 * -------------------------------------------------------------------------
 * 4. _signatureParametersToAsn1 – exercised via explicit RSASSA‑PSS setup.
 * -------------------------------------------------------------------------
 */
describe('_signatureParametersToAsn1 via certificate generation', function () {
  it('encodes RSASSA‑PSS parameters correctly', function () {
    const cert = pki.createCertificate();
    // minimal but realistic fields
    const kp = generateKeypair();
    cert.publicKey = kp.publicKey;
    cert.setSubject([{shortName: 'CN', value: 'PSS Test'}]);
    cert.setIssuer([{shortName: 'CN', value: 'PSS Issuer'}]);
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000); // +1 day

    // explicitly request RSASSA‑PSS parameters
    cert.signatureOid = oids['RSASSA-PSS'];
    cert.signatureParameters = {
      hash: {algorithmOid: oids['sha256']},
      mgf: {
        algorithmOid: oids['mgf1'],
        hash: {algorithmOid: oids['sha256']}
      },
      saltLength: 20
    };

    // sign with a dummy RSA key (the signature bytes are irrelevant for this test)
    cert.signature = kp.privateKey.sign(forge.md.sha256.create());

    const asn1Cert = pki.certificateToAsn1(cert);
    // signatureAlgorithm is the second element of the outer SEQUENCE
    const sigAlg = findAsn1Child(asn1Cert, 1);
    const params = findAsn1Child(sigAlg, 1); // parameters (may be NULL or SEQUENCE)

    // For RSASSA‑PSS we expect a SEQUENCE with up to three context‑specific fields
    assert.strictEqual(params.type, forge.asn1.Type.SEQUENCE);
    // Verify that the hashAlgorithm OID (context 0) is present
    const hashAlg = params.value.find(c => c.type === forge.asn1.Class.CONTEXT_SPECIFIC && c.tagClass === 0);
    assert(hashAlg, 'hashAlgorithm field missing');
    // Verify that the mgfAlgorithm OID (context 1) is present
    const mgfAlg = params.value.find(c => c.type === forge.asn1.Class.CONTEXT_SPECIFIC && c.tagClass === 1);
    assert(mgfAlg, 'mgfAlgorithm field missing');
    // Verify that the saltLength (context 2) is present and equals 20
    const saltLen = params.value.find(c => c.type === forge.asn1.Class.CONTEXT_SPECIFIC && c.tagClass === 2);
    assert(saltLen, 'saltLength field missing');
    const intObj = findAsn1Child(saltLen, 0);
    const decodedSalt = forge.asn1.derToInteger(intObj.value);
    assert.strictEqual(decodedSalt, 20);
  });
});

/**
 * -------------------------------------------------------------------------
 * 5. _readSignatureParameters – exercised by re‑parsing a certificate that
 *    we constructed with explicit PSS parameters.
 * -------------------------------------------------------------------------
 */
describe('_readSignatureParameters via certificate parsing', function () {
  it('recovers the same parameters after ASN.1 round‑trip', function () {
    const cert = pki.createCertificate();
    const kp = generateKeypair();
    cert.publicKey = kp.publicKey;
    cert.setSubject([{shortName: 'CN', value: 'RoundTrip'}]);
    cert.setIssuer([{shortName: 'CN', value: 'RoundTrip CA'}]);
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.signatureOid = oids['RSASSA-PSS'];
    cert.signatureParameters = {
      hash: {algorithmOid: oids['sha384']},
      mgf: {
        algorithmOid: oids['mgf1'],
        hash: {algorithmOid: oids['sha384']}
      },
      saltLength: 32
    };
    cert.signature = kp.privateKey.sign(forge.md.sha384.create());

    // Serialize and then deserialize with computeHash = true (forces parsing)
    const asn1Obj = pki.certificateToAsn1(cert);
    const parsed = pki.certificateFromAsn1(asn1Obj, true);

    assert.strictEqual(parsed.signatureOid, oids['RSASSA-PSS']);
    const params = parsed.signatureParameters;
    assert(params.hash, 'hash object missing');
    assert.strictEqual(params.hash.algorithmOid, oids['sha384']);
    assert(params.mgf, 'mgf object missing');
    assert.strictEqual(params.mgf.algorithmOid, oids['mgf1']);
    assert.strictEqual(params.mgf.hash.algorithmOid, oids['sha384']);
    assert.strictEqual(params.saltLength, 32);
  });
});

/**
 * -------------------------------------------------------------------------
 * 6. _createSignatureDigest – exercised via cert.sign() and error handling.
 * -------------------------------------------------------------------------
 */
describe('_createSignatureDigest via certificate signing', function () {
  it('uses the requested digest algorithm when signing', function () {
    const cert = pki.createCertificate();
    const kp = generateKeypair();
    cert.publicKey = kp.publicKey;
    cert.setSubject([{shortName: 'CN', value: 'Digest Test'}]);
    cert.setIssuer([{shortName: 'CN', value: 'Digest Test'}]);
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);

    // Explicitly provide a SHA‑256 message digest
    const md = forge.md.sha256.create();
    cert.sign(kp.privateKey, md);

    // The internal md should be the same instance we passed in
    assert.strictEqual(cert.md, md);
    assert.strictEqual(cert.md.algorithm, 'sha256');
  });

  it('throws a clear error for an unknown digest algorithm', function () {
    const cert = pki.createCertificate();
    const kp = generateKeypair();
    cert.publicKey = kp.publicKey;
    cert.setSubject([{shortName: 'CN', value: 'Bad Digest'}]);
    cert.setIssuer([{shortName: 'CN', value: 'Bad Digest'}]);
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);

    // Craft a bogus md object that pretends to be a digest but has an unknown name
    const fakeMd = {algorithm: 'unknownAlgo', create: () => fakeMd, start: () => {}, update: () => {}};

    // The sign method will attempt to map fakeMd.algorithm -> OID and fail
    assert.throws(() => cert.sign(kp.privateKey, fakeMd), /Unknown message digest algorithm OID/);
  });
});

/**
 * -------------------------------------------------------------------------
 * 7. _verifySignature – exercised via cert.verify() and csr.verify().
 * -------------------------------------------------------------------------
 */
describe('_verifySignature via verification APIs', function () {
  it('verifies a child certificate signed by its issuer', function () {
    // ----- Root (self‑signed) -----
    const root = pki.createCertificate();
    const rootKp = generateKeypair();
    root.publicKey = rootKp.publicKey;
    root.setSubject([{shortName: 'CN', value: 'Root CA'}]);
    root.setIssuer([{shortName: 'CN', value: 'Root CA'}]);
    root.validity.notBefore = new Date('2020-01-01');
    root.validity.notAfter = new Date('2030-01-01');
    root.setExtensions([{
      name: 'basicConstraints',
      cA: true,
      critical: true
    }]);
    root.sign(rootKp.privateKey);

    // ----- Intermediate (signed by root) -----
    const intermediate = pki.createCertificate();
    const intKp = generateKeypair();
    intermediate.publicKey = intKp.publicKey;
    intermediate.setSubject([{shortName: 'CN', value: 'Intermediate CA'}]);
    intermediate.setIssuer(root.subject.attributes);
    intermediate.validity.notBefore = new Date('2021-01-01');
    intermediate.validity.notAfter = new Date('2029-01-01');
    intermediate.setExtensions([{
      name: 'basicConstraints',
      cA: true,
      critical: true
    }]);
    intermediate.sign(rootKp.privateKey);

    // ----- End‑entity (signed by intermediate) -----
    const leaf = pki.createCertificate();
    const leafKp = generateKeypair();
    leaf.publicKey = leafKp.publicKey;
    leaf.setSubject([{shortName: 'CN', value: 'Leaf'}]);
    leaf.setIssuer(intermediate.subject.attributes);
    leaf.validity.notBefore = new Date('2022-01-01');
    leaf.validity.notAfter = new Date('2028-01-01');
    leaf.sign(intKp.privateKey);

    // Verify chain: leaf -> intermediate -> root
    const caStore = pki.createCaStore([root]);
    assert.strictEqual(pki.verifyCertificateChain(caStore, [leaf, intermediate]), true);
  });

  it('fails verification when the signature is tampered', function () {
    const root = pki.createCertificate();
    const rootKp = generateKeypair();
    root.publicKey = rootKp.publicKey;
    root.setSubject([{shortName: 'CN', value: 'Root'}]);
    root.setIssuer([{shortName: 'CN', value: 'Root'}]);
    root.validity.notBefore = new Date();
    root.validity.notAfter = new Date(Date.now() + 86400000);
    root.sign(rootKp.privateKey);

    // Clone the ASN.1, corrupt the signature bitstring
    const asn1Obj = pki.certificateToAsn1(root);
    const signatureBitString = asn1Obj.value[2]; // SignatureValue
    // flip a byte in the BITSTRING payload (skip the unused‑bits byte)
    const corrupted = String.fromCharCode(signatureBitString.value.charCodeAt(0)) +
                      String.fromCharCode(signatureBitString.value.charCodeAt(1) ^ 0xFF) +
                      signatureBitString.value.slice(2);
    signatureBitString.value = corrupted;

    const corruptedCert = pki.certificateFromAsn1(asn1Obj, true);
    const caStore = pki.createCaStore([root]); // root is trusted
    assert.throws(() => pki.verifyCertificateChain(caStore, [corruptedCert]), /bad_certificate/);
  });
});

/**
 * -------------------------------------------------------------------------
 * 8. _dnToAsn1 – exercised via distinguishedNameToAsn1().
 * -------------------------------------------------------------------------
 */
describe('_dnToAsn1 via distinguishedNameToAsn1', function () {
  it('produces a correct RDNSequence for a set of attributes', function () {
    const dn = {
      attributes: [
        {shortName: 'CN', value: 'Alice'},
        {shortName: 'C', value: 'US'}
      ]
    };
    const asn1Dn = pki.distinguishedNameToAsn1(dn);
    // The RDNSequence is a SEQUENCE of SETs
    assert.strictEqual(asn1Dn.type, forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Dn.value.length, 2);
    // First SET should contain CN OID
    const set0 = asn1Dn.value[0];
    const seq0 = set0.value[0];
    const oid0 = seq0.value[0];
    assert.strictEqual(oid0.type, forge.asn1.Type.OID);
    assert.strictEqual(forge.asn1.derToOid(oid0.value), oids['commonName']);
    // Second SET should contain C OID
    const set1 = asn1Dn.value[1];
    const seq1 = set1.value[0];
    const oid1 = seq1.value[0];
    assert.strictEqual(forge.asn1.derToOid(oid1.value), oids['countryName']);
  });
});

/**
 * -------------------------------------------------------------------------
 * 9. _dateToAsn1 – exercised via certificate generation (pre‑ and post‑2050).
 * -------------------------------------------------------------------------
 */
describe('_dateToAsn1 via certificate validity encoding', function () {
  it('encodes dates before 2050 as UTCTime and after 2050 as GeneralizedTime', function () {
    const cert = pki.createCertificate();
    const kp = generateKeypair();
    cert.publicKey = kp.publicKey;
    cert.setSubject([{shortName: 'CN', value: 'Date Test'}]);
    cert.setIssuer([{shortName: 'CN', value: 'Date Test'}]);

    // before 2050
    cert.validity.notBefore = new Date('2049-12-31T12:00:00Z');
    cert.validity.notAfter  = new Date('2049-12-31T13:00:00Z');
    const asn1Before = pki.certificateToAsn1(cert);
    const typesBefore = getValidityTypes(asn1Before);
    assert.strictEqual(typesBefore.notBeforeType, forge.asn1.Type.UTCTIME);
    assert.strictEqual(typesBefore.notAfterType, forge.asn1.Type.UTCTIME);

    // after 2050
    cert.validity.notBefore = new Date('2051-01-01T00:00:00Z');
    cert.validity.notAfter  = new Date('2051-01-01T01:00:00Z');
    const asn1After = pki.certificateToAsn1(cert);
    const typesAfter = getValidityTypes(asn1After);
    assert.strictEqual(typesAfter.notBeforeType, forge.asn1.Type.GENERALIZEDTIME);
    assert.strictEqual(typesAfter.notAfterType, forge.asn1.Type.GENERALIZEDTIME);
  });
});

/**
 * -------------------------------------------------------------------------
 * 10. _CRIAttributesToAsn1 – exercised via CSR creation.
 * -------------------------------------------------------------------------
 */
describe('_CRIAttributesToAsn1 via certification request', function () {
  it('produces correct ASN.1 for custom CSR attributes', function () {
    const csr = pki.createCertificationRequest();
    const kp = generateKeypair();
    csr.publicKey = kp.publicKey;
    csr.setSubject([{shortName: 'CN', value: 'CSR Test'}]);

    // Add a simple attribute (extensionRequest) with one extension
    const ext = {
      name: 'basicConstraints',
      cA: false,
      critical: true
    };
    const attr = {
      type: oids['extensionRequest'],
      value: [], // will be filled by _fillMissingFields when we add it
      extensions: [ext]
    };
    csr.addAttribute(attr);

    const asn1Csr = pki.certificationRequestToAsn1(csr);
    // The CSRInfo is the first element; attributes are the fourth element (context 0)
    const cri = asn1Csr.value[0];
    const attrContainer = cri.value[3]; // context-specific [0] containing SET of attributes
    // The SET should contain one SEQUENCE (our attribute)
    const seqAttr = attrContainer.value[0];
    // Verify the attribute type OID matches extensionRequest
    const oidAttr = seqAttr.value[0];
    assert.strictEqual(forge.asn1.derToOid(oidAttr.value), oids['extensionRequest']);
    // Verify that the attribute value is a SET containing our extension SEQUENCE
    const setVal = seqAttr.value[1];
    assert.strictEqual(setVal.type, forge.asn1.Type.SET);
    const extSeq = setVal.value[0];
    // The extension SEQUENCE should have the extnID OID equal to basicConstraints
    const extnId = extSeq.value[0];
    assert.strictEqual(forge.asn1.derToOid(extnId.value), oids['basicConstraints']);
  });
});
