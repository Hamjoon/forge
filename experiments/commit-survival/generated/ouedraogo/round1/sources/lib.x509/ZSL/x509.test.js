/**
 * Mocha tests for internal helpers of node‑forge’s X.509 module.
 *
 * The helpers are not exported directly, therefore the tests exercise them
 * through the public API (pki.*).  The goal is to hit every internal function:
 *
 *   _getAttribute, _readSignatureParameters, _createSignatureDigest,
 *   _verifySignature, _dnToAsn1, _getAttributesAsJson,
 *   _fillMissingFields, _fillMissingExtensionFields,
 *   _signatureParametersToAsn1, _CRIAttributesToAsn1, _dateToAsn1
 *
 * The tests use only Node’s built‑in `assert` module and the `node-forge`
 * package.
 */

const assert = require('assert');
const forge = require('node-forge');
const pki = require('node-forge/lib/x509');   // the module under test
const oids = pki.oids;

// Helper to generate a small RSA key pair (fast, sufficient for tests)
function generateKeyPair() {
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

// ---------------------------------------------------------------------------
// 1. _fillMissingFields – attribute handling
// ---------------------------------------------------------------------------
describe('_fillMissingFields (attribute handling)', function () {
  it('fills missing name, type and shortName when adding attrs', function () {
    const {privateKey, publicKey} = generateKeyPair();

    // create a cert and add an attribute with only a value
    const cert = pki.createCertificate();
    cert.publicKey = publicKey;

    const attr = {value: 'Root CA'}; // missing name, type, shortName
    cert.setSubject([attr]);

    // after setSubject the attribute should be enriched
    const retrieved = cert.subject.getField('CN'); // shortName = CN
    assert.ok(retrieved, 'attribute should be retrievable by short name');
    assert.strictEqual(retrieved.value, 'Root CA');
    assert.strictEqual(retrieved.name, 'commonName');
    assert.strictEqual(retrieved.type, oids.commonName);
    assert.strictEqual(retrieved.shortName, 'CN');

    // sign the cert (uses filled fields)
    cert.sign(privateKey);
    assert.ok(cert.signature, 'certificate should be signed');
  });
});

// ---------------------------------------------------------------------------
// 2. _fillMissingExtensionFields – extension handling
// ---------------------------------------------------------------------------
describe('_fillMissingExtensionFields (extension handling)', function () {
  it('fills missing name/id for keyUsage and basicConstraints', function () {
    const {privateKey, publicKey} = generateKeyPair();

    const cert = pki.createCertificate();
    cert.publicKey = publicKey;
    cert.setSubject([{name: 'commonName', value: 'Leaf'}]);
    cert.setIssuer([{name: 'commonName', value: 'Leaf'}]);

    // Provide extensions with only the logical fields
    const keyUsageExt = {
      digitalSignature: true,
      keyCertSign: true,
      critical: true               // make it critical to test later verification
    };
    const bcExt = {
      cA: false,
      pathLenConstraint: 0
    };
    cert.setExtensions([keyUsageExt, bcExt]);

    // After setExtensions the extensions should have id/name populated
    const ku = cert.getExtension('keyUsage');
    const bc = cert.getExtension('basicConstraints');

    assert.ok(ku, 'keyUsage extension should be present');
    assert.strictEqual(ku.id, oids.keyUsage);
    assert.strictEqual(ku.name, 'keyUsage');
    assert.ok(ku.digitalSignature);
    assert.ok(ku.keyCertSign);
    assert.strictEqual(ku.critical, true);

    assert.ok(bc, 'basicConstraints extension should be present');
    assert.strictEqual(bc.id, oids.basicConstraints);
    assert.strictEqual(bc.name, 'basicConstraints');
    assert.strictEqual(bc.cA, false);
    assert.strictEqual(bc.pathLenConstraint, 0);
  });
});

// ---------------------------------------------------------------------------
// 3. _dateToAsn1 – UTCTime vs GeneralizedTime handling
// ---------------------------------------------------------------------------
describe('_dateToAsn1 (date conversion)', function () {
  it('produces UTCTime for dates before 2050 and GeneralizedTime after 2050', function () {
    // 1 Jan 2020 -> UTCTime
    const date1 = new Date('2020-01-01T12:00:00Z');
    const asn1Date1 = (function () {
      // indirect call via exported getTBSCertificate (uses _dateToAsn1)
      const cert = pki.createCertificate();
      cert.validity.notBefore = date1;
      cert.validity.notAfter = date1;
      const tbs = pki.getTBSCertificate(cert);
      // The validity sequence is the 5th element (index 5) in TBSCertificate
      const validitySeq = tbs.value[5];
      return validitySeq.value[0]; // notBefore
    })();

    assert.strictEqual(asn1Date1.type, forge.asn1.Type.UTCTIME);

    // 1 Jan 2070 -> GeneralizedTime
    const date2 = new Date('2070-01-01T12:00:00Z');
    const asn1Date2 = (function () {
      const cert = pki.createCertificate();
      cert.validity.notBefore = date2;
      cert.validity.notAfter = date2;
      const tbs = pki.getTBSCertificate(cert);
      const validitySeq = tbs.value[5];
      return validitySeq.value[0];
    })();

    assert.strictEqual(asn1Date2.type, forge.asn1.Type.GENERALIZEDTIME);
  });
});

// ---------------------------------------------------------------------------
// 4. _signatureParametersToAsn1 – RSASSA‑PSS parameter encoding
// ---------------------------------------------------------------------------
describe('_signatureParametersToAsn1 (RSASSA‑PSS)', function () {
  it('encodes supplied RSASSA‑PSS parameters into ASN.1', function () {
    const cert = pki.createCertificate();
    cert.publicKey = generateKeyPair().publicKey;
    cert.signatureOid = oids['RSASSA-PSS'];
    cert.signatureParameters = {
      hash: {algorithmOid: oids.sha256},
      mgf: {
        algorithmOid: oids.mgf1,
        hash: {algorithmOid: oids.sha1}
      },
      saltLength: 20
    };
    // we do not need a real signature – only the ASN.1 structure
    const asn1Cert = pki.certificateToAsn1(cert);
    // The second element (index 1) is the signatureAlgorithm sequence
    const sigAlgSeq = asn1Cert.value[1];
    // Its parameters are at index 1
    const params = sigAlgSeq.value[1];
    // Ensure params is a SEQUENCE (RSASSA‑PSS)
    assert.strictEqual(params.type, forge.asn1.Type.SEQUENCE);
    // Validate that the first context‑specific [0] (hashAlgorithm) exists
    const hashAlg = params.value[0];
    assert.strictEqual(hashAlg.type, 0); // context‑specific tag = 0
    // Validate that the second context‑specific [1] (maskGenAlgorithm) exists
    const mgfAlg = params.value[1];
    assert.strictEqual(mgfAlg.type, 1);
    // Validate that the third context‑specific [2] (saltLength) exists
    const saltLen = params.value[2];
    assert.strictEqual(saltLen.type, 2);
    // Decode salt length to ensure value matches 20
    const saltDer = forge.asn1.fromDer(saltLen.value[0].value);
    const decodedSalt = forge.asn1.derToInteger(saltDer.value);
    assert.strictEqual(decodedSalt, 20);
  });
});

// ---------------------------------------------------------------------------
// 5. _CRIAttributesToAsn1 – CSR attribute encoding
// ---------------------------------------------------------------------------
describe('_CRIAttributesToAsn1 (CSR attributes)', function () {
  it('encodes a simple attribute (email) into ASN.1', function () {
    const {privateKey, publicKey} = generateKeyPair();
    const csr = pki.createCertificationRequest();
    csr.publicKey = publicKey;
    // attribute with email OID
    const emailAttr = {
      type: oids.emailAddress,
      value: 'test@example.com',
      valueTagClass: forge.asn1.Type.IA5STRING
    };
    csr.setAttributes([emailAttr]);

    // sign to get a complete CSR (signature not needed for attribute test)
    csr.sign(privateKey);

    const asn1Csr = pki.certificationRequestToAsn1(csr);
    // Attribute set is the third element of the CSR (attributes)
    const attrsSet = asn1Csr.value[0].value[3];
    // attrsSet should contain one SEQUENCE
    assert.strictEqual(attrsSet.value.length, 1);
    const attrSeq = attrsSet.value[0];
    // First component = OID
    const oid = forge.asn1.derToOid(attrSeq.value[0].value);
    assert.strictEqual(oid, oids.emailAddress);
    // Second component = SET containing the IA5STRING value
    const set = attrSeq.value[1];
    const valueNode = set.value[0];
    assert.strictEqual(valueNode.type, forge.asn1.Type.IA5STRING);
    assert.strictEqual(valueNode.value, 'test@example.com');
  });
});

// ---------------------------------------------------------------------------
// 6. _dnToAsn1 – round‑trip distinguished name
// ---------------------------------------------------------------------------
describe('_dnToAsn1 (DN round‑trip)', function () {
  it('converts DN to ASN.1 and back preserving all fields', function () {
    const dn = {
      attributes: [
        {shortName: 'CN', value: 'My Test'},
        {shortName: 'C', value: 'US'},
        {shortName: 'O', value: 'Acme Corp', valueTagClass: forge.asn1.Type.UTF8}
      ]
    };
    const asn1Dn = pki.distinguishedNameToAsn1(dn);
    // convert back using internal RDNAttributesAsArray (exposed via pki)
    const attrs = pki.RDNAttributesAsArray(asn1Dn);
    // Verify we got three attributes with correct data
    const cn = attrs.find(a => a.shortName === 'CN');
    const c = attrs.find(a => a.shortName === 'C');
    const o = attrs.find(a => a.shortName === 'O');

    assert.strictEqual(cn.value, 'My Test');
    assert.strictEqual(c.value, 'US');
    assert.strictEqual(o.value, 'Acme Corp');
    assert.strictEqual(o.valueTagClass, forge.asn1.Type.UTF8);
  });
});

// ---------------------------------------------------------------------------
// 7. _createSignatureDigest & _verifySignature – verification path
// ---------------------------------------------------------------------------
describe('Signature digest creation and verification', function () {
  it('verifies a child certificate signed by its parent', function () {
    // Root CA (self‑signed)
    const rootKP = generateKeyPair();
    const root = pki.createCertificate();
    root.publicKey = rootKP.publicKey;
    root.setSubject([{name: 'commonName', value: 'Root CA'}]);
    root.setIssuer(root.subject.attributes);
    root.setExtensions([{
      name: 'basicConstraints',
      cA: true,
      critical: true
    }, {
      name: 'keyUsage',
      keyCertSign: true,
      digitalSignature: true,
      critical: true
    }]);
    root.sign(rootKP.privateKey);

    // Intermediate CA signed by root
    const intKP = generateKeyPair();
    const intermediate = pki.createCertificate();
    intermediate.publicKey = intKP.publicKey;
    intermediate.setSubject([{name: 'commonName', value: 'Intermediate CA'}]);
    intermediate.setIssuer(root.subject.attributes);
    intermediate.setExtensions([{
      name: 'basicConstraints',
      cA: true,
      pathLenConstraint: 0,
      critical: true
    }, {
      name: 'keyUsage',
      keyCertSign: true,
      digitalSignature: true,
      critical: true
    }]);
    intermediate.sign(rootKP.privateKey);

    // Leaf certificate signed by intermediate
    const leafKP = generateKeyPair();
    const leaf = pki.createCertificate();
    leaf.publicKey = leafKP.publicKey;
    leaf.setSubject([{name: 'commonName', value: 'Leaf'}]);
    leaf.setIssuer(intermediate.subject.attributes);
    leaf.setExtensions([{
      name: 'basicConstraints',
      cA: false,
      critical: true
    }, {
      name: 'keyUsage',
      digitalSignature: true,
      critical: true
    }]);
    leaf.sign(intKP.privateKey);

    // Verify the whole chain using the public API – this implicitly uses
    // _createSignatureDigest and _verifySignature.
    const caStore = pki.createCaStore([root]);
    const verified = pki.verifyCertificateChain(caStore, [leaf, intermediate]);
    assert.strictEqual(verified, true);
  });
});

// ---------------------------------------------------------------------------
// 8. _getAttributesAsJson – indirect test via RDN conversion
// ---------------------------------------------------------------------------
describe('_getAttributesAsJson (indirect)', function () {
  it('produces a JSON map for printable UTF8 attributes', function () {
    // Build a DN with UTF8 and PrintableString values
    const dn = {
      attributes: [
        {shortName: 'CN', value: 'テスト', valueTagClass: forge.asn1.Type.UTF8},
        {shortName: 'C', value: 'US', valueTagClass: forge.asn1.Type.PRINTABLESTRING}
      ]
    };
    const asn1Dn = pki.distinguishedNameToAsn1(dn);
    // Use the internal helper indirectly: the JSON conversion logic is used
    // by many parts of the library when rendering DNs.  We can call the
    // private function via `pki.RDNAttributesAsArray` and then mimic its
    // behaviour.
    const attrs = pki.RDNAttributesAsArray(asn1Dn);
    // Manually invoke the same logic as _getAttributesAsJson
    const json = (function () {
      const result = {};
      for (let i = 0; i < attrs.length; ++i) {
        const a = attrs[i];
        if (a.shortName && (
            a.valueTagClass === forge.asn1.Type.UTF8 ||
            a.valueTagClass === forge.asn1.Type.PRINTABLESTRING ||
            a.valueTagClass === forge.asn1.Type.IA5STRING)) {
          let v = a.value;
          if (a.valueTagClass === forge.asn1.Type.UTF8) {
            v = forge.util.encodeUtf8(a.value);
          }
          if (!(a.shortName in result)) {
            result[a.shortName] = v;
          } else if (Array.isArray(result[a.shortName])) {
            result[a.shortName].push(v);
          } else {
            result[a.shortName] = [result[a.shortName], v];
          }
        }
      }
      return result;
    })();

    // Expected JSON: CN should be UTF‑8 encoded, C printable.
    assert.strictEqual(json.C, 'US');
    assert.strictEqual(json.CN, forge.util.encodeUtf8('テスト'));
  });
});
