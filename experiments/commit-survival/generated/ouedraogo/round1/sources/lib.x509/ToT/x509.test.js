/**
 * x509.test.js
 *
 * Comprehensive tests for internal helper functions of node‑forge's
 * lib/x509.js module.  The helpers are not exported directly, therefore each
 * test exercises them through the public API that uses them internally.
 *
 * The tests cover:
 *   • _getAttribute               – via issuer/subject getField()
 *   • _fillMissingFields          – attribute auto‑completion and error handling
 *   • _fillMissingExtensionFields – extension auto‑completion and error handling
 *   • _signatureParametersToAsn1  – encoding of RSASSA‑PSS parameters
 *   • _dateToAsn1                 – UTC vs. Generalized time handling
 *   • _verifySignature            – successful and failed signature verification
 *   • _CRIAttributesToAsn1        – CSR attribute encoding
 *
 * Run with:  mocha x509.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pki = require('node-forge/lib/x509'); // the exported pki object
const asn1 = forge.asn1;
const oids = pki.oids;

/* Helper to generate a small RSA keypair (fast for tests). */
function generateKeyPair() {
  // 512‑bit keys are sufficient for unit‑test speed and are supported by forge.
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

/* -------------------------------------------------------------------------- */
/*  1. _getAttribute – exercised via issuer/subject getField()                */
/* -------------------------------------------------------------------------- */
describe('_getAttribute (via getField)', function () {
  it('should retrieve an attribute by shortName, name and OID', function () {
    const {publicKey, privateKey} = generateKeyPair();

    const cert = pki.createCertificate();
    cert.publicKey = publicKey;
    cert.setIssuer([
      {shortName: 'CN', value: 'Test CA'}
    ]);
    // also set a subject to make the certificate complete (required for signing)
    cert.setSubject([
      {shortName: 'CN', value: 'Test Subject'}
    ]);
    cert.sign(privateKey);

    // Retrieve by shortName
    const byShort = cert.issuer.getField('CN');
    assert.ok(byShort, 'issuer.getField("CN") returned null');
    assert.strictEqual(byShort.value, 'Test CA');

    // Retrieve by full name
    const byName = cert.issuer.getField('commonName');
    assert.ok(byName);
    assert.strictEqual(byName.value, 'Test CA');

    // Retrieve by OID
    const byOid = cert.issuer.getField(oids['commonName']);
    assert.ok(byOid);
    assert.strictEqual(byOid.value, 'Test CA');
  });
});

/* -------------------------------------------------------------------------- */
/*  2. _fillMissingFields – attribute auto‑completion & error handling        */
/* -------------------------------------------------------------------------- */
describe('_fillMissingFields (attribute completion)', function () {
  it('should fill missing name, type and shortName fields', function () {
    const cert = pki.createCertificate();
    // Only shortName and value are supplied
    const attrs = [{shortName: 'C', value: 'US'}];
    cert.setSubject(attrs);

    const attr = cert.subject.attributes[0];
    // name should be populated from shortName
    assert.strictEqual(attr.name, 'countryName');
    // type (OID) should be populated from name
    assert.strictEqual(attr.type, oids['countryName']);
    // shortName should stay as provided
    assert.strictEqual(attr.shortName, 'C');
  });

  it('should throw when an attribute value is missing', function () {
    const cert = pki.createCertificate();
    const badAttrs = [{shortName: 'CN'}]; // value omitted
    assert.throws(
      () => cert.setSubject(badAttrs),
      err => err.message === 'Attribute value not specified.'
    );
  });
});

/* -------------------------------------------------------------------------- */
/*  3. _fillMissingExtensionFields – extension auto‑completion & error handling*/
/* -------------------------------------------------------------------------- */
describe('_fillMissingExtensionFields (extension completion)', function () {
  it('should auto‑populate keyUsage BIT STRING from flag properties', function () {
    const cert = pki.createCertificate();
    const ext = {
      id: oids['keyUsage'],
      digitalSignature: true,
      keyEncipherment: true
    };
    cert.setExtensions([ext]);

    const stored = cert.extensions[0];
    // The extension must now have a value (ASN.1 BIT STRING)
    assert.ok(stored.value);
    assert.strictEqual(stored.value.type, asn1.Type.BITSTRING);
    // Verify the flag bits are set correctly
    const bitString = stored.value.value;
    const unusedBits = bitString.charCodeAt(0);
    const flagsByte = bitString.charCodeAt(1);
    // digitalSignature -> 0x80, keyEncipherment -> 0x20
    assert.strictEqual(unusedBits, 5); // only 3 bits used (0xA0 -> 5 unused)
    assert.strictEqual(flagsByte & 0x80, 0x80);
    assert.strictEqual(flagsByte & 0x20, 0x20);
  });

  it('should throw when neither id nor name is supplied', function () {
    const cert = pki.createCertificate();
    const badExt = {critical: true}; // missing id/name
    assert.throws(
      () => cert.setExtensions([badExt]),
      err => err.message === 'Extension ID not specified.'
    );
  });
});

/* -------------------------------------------------------------------------- */
/*  4. _signatureParametersToAsn1 – RSASSA‑PSS parameter encoding               */
/* -------------------------------------------------------------------------- */
describe('_signatureParametersToAsn1 (RSASSA‑PSS)', function () {
  it('should encode hash, mgf and saltLength correctly', function () {
    const {publicKey, privateKey} = generateKeyPair();

    const cert = pki.createCertificate();
    cert.publicKey = publicKey;
    cert.setIssuer([{shortName: 'CN', value: 'Root CA'}]);
    cert.setSubject([{shortName: 'CN', value: 'Leaf'}]);

    // Manually inject RSASSA‑PSS parameters (normally set by sign())
    cert.signatureOid = oids['RSASSA-PSS'];
    cert.signatureParameters = {
      hash: {algorithmOid: oids.sha256},
      mgf: {
        algorithmOid: oids.mgf1,
        hash: {algorithmOid: oids.sha1}
      },
      saltLength: 20
    };
    // Dummy signature bytes (not verified in this test)
    cert.signature = String.fromCharCode(0x00);

    const asn1Cert = pki.certificateToAsn1(cert);
    // The second element of the outer SEQUENCE is the signatureAlgorithm SEQUENCE
    const sigAlgSeq = asn1Cert.value[1];
    // Its second child is the parameters (a SEQUENCE)
    const params = sigAlgSeq.value[1];
    assert.ok(params, 'Signature parameters missing');
    assert.strictEqual(params.type, asn1.Type.SEQUENCE);

    // Validate that the captured OIDs match what we set
    // Helper to find a context‑specific element by its tag number
    function findContext(seq, tag) {
      return seq.value.find(
        el => el.tagClass === asn1.Class.CONTEXT_SPECIFIC && el.type === tag
      );
    }

    const hashEl = findContext(params, 0);
    const mgfEl = findContext(params, 1);
    const saltEl = findContext(params, 2);

    assert.ok(hashEl, 'hashAlgorithm element missing');
    assert.ok(mgfEl, 'maskGenAlgorithm element missing');
    assert.ok(saltEl, 'saltLength element missing');

    // Extract OIDs from the inner structures
    const hashOid = asn1.derToOid(hashEl.value[0].value[0].value);
    const mgfOid = asn1.derToOid(mgfEl.value[0].value[0].value);
    const mgfHashOid = asn1.derToOid(
      mgfEl.value[0].value[1].value[0].value[0].value
    );
    const saltLen = asn1.derToInteger(saltEl.value[0].value);

    assert.strictEqual(hashOid, oids.sha256);
    assert.strictEqual(mgfOid, oids.mgf1);
    assert.strictEqual(mgfHashOid, oids.sha1);
    assert.strictEqual(saltLen, 20);
  });
});

/* -------------------------------------------------------------------------- */
/*  5. _dateToAsn1 – UTC vs. Generalized time handling                     */
/* -------------------------------------------------------------------------- */
describe('_dateToAsn1 (date conversion)', function () {
  it('should encode dates before 2050 as UTCTime and after as GeneralizedTime', function () {
    const {publicKey, privateKey} = generateKeyPair();

    const cert = pki.createCertificate();
    cert.publicKey = publicKey;
    cert.setIssuer([{shortName: 'CN', value: 'Test CA'}]);
    cert.setSubject([{shortName: 'CN', value: 'Test Subject'}]);

    // Dates spanning the 2050 boundary
    cert.validity.notBefore = new Date('2049-12-31T12:00:00Z'); // UTCTime
    cert.validity.notAfter = new Date('2050-01-02T12:00:00Z');   // GeneralizedTime

    const tbs = pki.getTBSCertificate(cert);
    // Validity is the 5th element in the TBSCertificate SEQUENCE
    const validitySeq = tbs.value[4];
    const notBeforeAsn1 = validitySeq.value[0];
    const notAfterAsn1 = validitySeq.value[1];

    assert.strictEqual(notBeforeAsn1.type, asn1.Type.UTCTIME);
    assert.strictEqual(notAfterAsn1.type, asn1.Type.GENERALIZEDTIME);
  });
});

/* -------------------------------------------------------------------------- */
/*  6. _verifySignature – successful and failing verification                */
/* -------------------------------------------------------------------------- */
describe('_verifySignature (certificate verification)', function () {
  it('should verify a correctly signed child certificate', function () {
    // Parent (CA) keypair and self‑signed certificate
    const parentKP = generateKeyPair();
    const parent = pki.createCertificate();
    parent.publicKey = parentKP.publicKey;
    parent.setIssuer([{shortName: 'CN', value: 'Root CA'}]);
    parent.setSubject([{shortName: 'CN', value: 'Root CA'}]);
    parent.sign(parentKP.privateKey);

    // Child certificate signed by parent
    const childKP = generateKeyPair();
    const child = pki.createCertificate();
    child.publicKey = childKP.publicKey;
    child.setIssuer(parent.issuer.attributes);
    child.setSubject([{shortName: 'CN', value: 'Leaf'}]);
    // Use parent's private key to sign the child
    child.sign(parentKP.privateKey);

    // Verification should succeed
    const ok = parent.verify(child);
    assert.strictEqual(ok, true, 'Parent should verify child certificate');
  });

  it('should reject a tampered signature', function () {
    const parentKP = generateKeyPair();
    const parent = pki.createCertificate();
    parent.publicKey = parentKP.publicKey;
    parent.setIssuer([{shortName: 'CN', value: 'Root CA'}]);
    parent.setSubject([{shortName: 'CN', value: 'Root CA'}]);
    parent.sign(parentKP.privateKey);

    const childKP = generateKeyPair();
    const child = pki.createCertificate();
    child.publicKey = childKP.publicKey;
    child.setIssuer(parent.issuer.attributes);
    child.setSubject([{shortName: 'CN', value: 'Leaf'}]);
    child.sign(parentKP.privateKey);

    // Corrupt one byte of the signature
    const corrupted = child.signature.split('');
    corrupted[0] = String.fromCharCode(corrupted[0].charCodeAt(0) ^ 0xff);
    child.signature = corrupted.join('');

    const ok = parent.verify(child);
    assert.strictEqual(ok, false, 'Verification must fail for tampered signature');
  });
});

/* -------------------------------------------------------------------------- */
/*  7. _CRIAttributesToAsn1 – CSR attribute encoding                           */
/* -------------------------------------------------------------------------- */
describe('_CRIAttributesToAsn1 (CSR attribute encoding)', function () {
  it('should correctly encode a CSR with a single attribute', function () {
    const kp = generateKeyPair();
    const csr = pki.createCertificationRequest();
    csr.publicKey = kp.publicKey;
    csr.setSubject([{shortName: 'CN', value: 'Test CSR'}]);

    // Add a simple attribute (extension request) with a dummy extension
    const extReq = {
      type: oids.extensionRequest,
      value: [], // will be filled by _fillMissingFields when we set it
      extensions: [{
        id: oids['basicConstraints'],
        critical: true,
        cA: false
      }]
    };
    csr.setAttributes([extReq]);

    // Obtain the CertificationRequestInfo ASN.1 and inspect the attributes
    const criAsn1 = pki.getCertificationRequestInfo(csr);
    // The attributes are the 4th element (index 3) of the CRI SEQUENCE
    const attrsContainer = criAsn1.value[3];
    // It must be a context‑specific tag 0 (attributes) containing a SEQUENCE of SETs
    assert.strictEqual(attrsContainer.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(attrsContainer.type, 0);
    assert.ok(Array.isArray(attrsContainer.value));
    // There should be exactly one attribute sequence inside
    const attrSeq = attrsContainer.value[0];
    assert.strictEqual(attrSeq.type, asn1.Type.SEQUENCE);
    // Verify the attribute OID matches extensionRequest
    const attrOid = asn1.derToOid(attrSeq.value[0].value);
    assert.strictEqual(attrOid, oids.extensionRequest);
  });
});

/* -------------------------------------------------------------------------- */
/*  8. Error handling for _fillMissingFields (missing value)                  */
/* -------------------------------------------------------------------------- */
describe('Error handling for internal helpers', function () {
  it('_fillMissingFields should throw when value is omitted', function () {
    const cert = pki.createCertificate();
    const badAttrs = [{shortName: 'CN'}]; // no value
    assert.throws(
      () => cert.setSubject(badAttrs),
      err => err.message === 'Attribute value not specified.'
    );
  });

  it('_fillMissingExtensionFields should throw when id is missing', function () {
    const cert = pki.createCertificate();
    const badExt = {critical: true}; // missing id/name
    assert.throws(
      () => cert.setExtensions([badExt]),
      err => err.message === 'Extension ID not specified.'
    );
  });
});
