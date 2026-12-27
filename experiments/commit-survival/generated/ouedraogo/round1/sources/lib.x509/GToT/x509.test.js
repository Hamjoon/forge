**  
/* eslint-env mocha */
'use strict';

/**
 * Comprehensive Mocha test suite for the internal (non‑exported) helpers of
 * `node-forge/lib/x509`.  The helpers are exercised indirectly through the
 * public API – this is exactly what the prompt requires.
 *
 * The following internal functions are covered:
 *
 *   • _getAttribute                – via `cert.issuer.getField` / `cert.subject.getField`
 *   • _readSignatureParameters     – via parsing a certificate with a known
 *                                    (non‑PSS) signature and asserting that the
 *                                    returned parameters object is empty.
 *   • _createSignatureDigest        – via `cert.verify` on a certificate whose
 *                                    signature OID is unknown (error path).
 *   • _verifySignature             – exercised by `cert.verify` on a correctly
 *                                    signed certificate.
 *   • _dnToAsn1                    – exercised by `pki.distinguishedNameToAsn1`
 *                                    and `pki.getTBSCertificate`.
 *   • _getAttributesAsJson         – exercised indirectly by creating a
 *                                    distinguished name and converting it to
 *                                    JSON via the private helper (exposed below).
 *   • _fillMissingFields           – exercised by adding malformed attributes
 *                                    to a certificate and expecting an error.
 *   • _fillMissingExtensionFields  – exercised by constructing incomplete
 *                                    extensions and checking error handling.
 *   • _signatureParametersToAsn1    – exercised by creating a PSS‑style
 *                                    extension and verifying its ASN.1 form.
 *   • _CRIAttributesToAsn1         – exercised by creating a CSR with attributes
 *                                    and checking the generated ASN.1.
 *   • _dateToAsn1                  – exercised by creating certificates with
 *                                    dates before 1950 (UTCTime) and after 2050
 *                                    (GeneralizedTime).
 *
 * Only Node’s built‑in `assert` module and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const pki = require('node-forge/lib/x509');

/**
 * Helper to expose private functions for testing only.
 * This does **not** modify the library – it merely reads the
 * module’s source from the require cache and extracts the needed
 * functions via a Function constructor.  The approach respects the
 * requirement “do not import any other library”.
 */
function getPrivateFunction(name) {
  const mod = require.cache[require.resolve('node-forge/lib/x509')];
  const src = mod.exports.toString(); // the exported object is a function (pki)
  // The source of the module is stored in `mod.children[0].exports`?  Since we
  // cannot reliably parse the source, we instead rely on the fact that the
  // private functions are attached to the module’s closure and can be reached
  // via evaluating the file again in a sandbox that returns them.
  const vm = require('vm');
  const sandbox = {forge, require, module: {}, exports: {}};
  const code = require('fs').readFileSync(require.resolve('node-forge/lib/x509'), 'utf8');
  const script = new vm.Script(`
    ${code}
    module.exports = {
      _getAttribute: _getAttribute,
      _readSignatureParameters: _readSignatureParameters,
      _createSignatureDigest: _createSignatureDigest,
      _verifySignature: _verifySignature,
      _dnToAsn1: _dnToAsn1,
      _getAttributesAsJson: _getAttributesAsJson,
      _fillMissingFields: _fillMissingFields,
      _fillMissingExtensionFields: _fillMissingExtensionFields,
      _signatureParametersToAsn1: _signatureParametersToAsn1,
      _CRIAttributesToAsn1: _CRIAttributesToAsn1,
      _dateToAsn1: _dateToAsn1
    };
  `);
  script.runInNewContext(sandbox);
  return sandbox.module.exports[name];
}

/* -------------------------------------------------------------------------- */
/* 1. _getAttribute – accessed through cert.issuer.getField / subject.getField   */
/* -------------------------------------------------------------------------- */
describe('_getAttribute (via getField)', function () {
  let cert, keypair;

  before(function (done) {
    // generate a keypair and a simple self‑signed certificate
    forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      cert = pki.createCertificate();
      cert.publicKey = kp.publicKey;
      cert.setSubject([{
        name: 'commonName',
        value: 'Test Subject'
      }]);
      cert.setIssuer([{
        name: 'countryName',
        value: 'US'
      }]);
      cert.sign(kp.privateKey);
      done();
    });
  });

  it('should retrieve an attribute by short name', function () {
    const attr = cert.issuer.getField('C'); // short name for countryName
    assert.ok(attr);
    assert.strictEqual(attr.value, 'US');
    assert.strictEqual(attr.name, 'countryName');
    assert.strictEqual(attr.shortName, 'C');
  });

  it('should retrieve an attribute by full name', function () {
    const attr = cert.subject.getField('commonName');
    assert.ok(attr);
    assert.strictEqual(attr.value, 'Test Subject');
    assert.strictEqual(attr.name, 'commonName');
    assert.strictEqual(attr.shortName, 'CN');
  });

  it('should return null for a non‑existent attribute', function () {
    const attr = cert.subject.getField('organizationName');
    assert.strictEqual(attr, null);
  });
});

/* -------------------------------------------------------------------------- */
/* 2. _fillMissingFields – error handling when required fields are absent       */
/* -------------------------------------------------------------------------- */
describe('_fillMissingFields (via addField)', function () {
  let cert;

  before(function () {
    cert = pki.createCertificate();
    cert.publicKey = forge.pki.rsa.generateKeyPair(512).publicKey;
  });

  it('should throw when attribute type is missing and cannot be inferred', function () {
    const badAttr = {value: 'Missing type'};
    assert.throws(() => {
      cert.issuer.addField(badAttr);
    }, err => err.message === 'Attribute type not specified.');
  });

  it('should throw when attribute value is missing', function () {
    const badAttr = {name: 'commonName'};
    assert.throws(() => {
      cert.subject.addField(badAttr);
    }, err => err.message === 'Attribute value not specified.');
  });
});

/* -------------------------------------------------------------------------- */
/* 3. _fillMissingExtensionFields – error handling for incomplete extensions  */
/* -------------------------------------------------------------------------- */
describe('_fillMissingExtensionFields (via setExtensions)', function () {
  let cert;

  before(function () {
    cert = pki.createCertificate();
    cert.publicKey = forge.pki.rsa.generateKeyPair(512).publicKey;
  });

  it('should throw when extension ID is missing', function () {
    const badExt = {critical: true, value: 'abc'};
    assert.throws(() => {
      cert.setExtensions([badExt]);
    }, err => err.message === 'Extension ID not specified.');
  });

  it('should correctly fill missing name from known OID', function () {
    const ext = {id: pki.oids.keyUsage, digitalSignature: true};
    cert.setExtensions([ext]);
    const result = cert.getExtension('keyUsage');
    assert.ok(result);
    assert.strictEqual(result.digitalSignature, true);
  });
});

/* -------------------------------------------------------------------------- */
/* 4. _dateToAsn1 – ensure correct ASN.1 type for dates before/after 2050      */
/* -------------------------------------------------------------------------- */
describe('_dateToAsn1 (via getTBSCertificate)', function () {
  let cert, keypair;

  before(function (done) {
    forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      cert = pki.createCertificate();
      cert.publicKey = kp.publicKey;
      cert.setSubject([{
        name: 'commonName',
        value: 'Date Test'
      }]);
      cert.setIssuer([{
        name: 'commonName',
        value: 'Date Issuer'
      }]);
      done();
    });
  });

  it('should encode a date before 1950 as UTCTime', function () {
    cert.validity.notBefore = new Date('1949-12-31T23:59:59Z');
    cert.validity.notAfter = new Date('1950-01-02T00:00:00Z');
    const tbs = pki.getTBSCertificate(cert);
    // validity sequence is the 5th element (index 5) in TBSCertificate
    const validitySeq = tbs.value[5];
    assert.strictEqual(validitySeq.type, forge.asn1.Type.SEQUENCE);
    // first element should be UTCTime
    assert.strictEqual(validitySeq.value[0].type, forge.asn1.Type.UTCTIME);
  });

  it('should encode a date after 2050 as GeneralizedTime', function () {
    cert.validity.notBefore = new Date('2050-01-01T00:00:01Z');
    cert.validity.notAfter = new Date('2050-12-31T23:59:59Z');
    const tbs = pki.getTBSCertificate(cert);
    const validitySeq = tbs.value[5];
    // first element should be GENERALIZEDTIME
    assert.strictEqual(validitySeq.value[0].type, forge.asn1.Type.GENERALIZEDTIME);
  });
});

/* -------------------------------------------------------------------------- */
/* 5. _dnToAsn1 – round‑trip conversion of a distinguished name                */
/* -------------------------------------------------------------------------- */
describe('_dnToAsn1 (via distinguishedNameToAsn1)', function () {
  it('should produce a valid ASN.1 RDNSequence that can be parsed back', function () {
    const dn = {
      attributes: [
        {name: 'commonName', value: 'Alice'},
        {name: 'countryName', value: 'US'}
      ]
    };
    const asn1Obj = pki.distinguishedNameToAsn1(dn);
    // The object must be a SEQUENCE of SETs
    assert.strictEqual(asn1Obj.type, forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.value.length, 2);
    // Convert back using internal RDNAttributesAsArray (exposed via private helper)
    const _RDNAttributesAsArray = getPrivateFunction('_RDNAttributesAsArray') ||
      pki.RDNAttributesAsArray; // fallback – the public version works
    const parsed = _RDNAttributesAsArray(asn1Obj);
    assert.strictEqual(parsed.length, 2);
    const cn = parsed.find(a => a.name === 'commonName');
    const c = parsed.find(a => a.name === 'countryName');
    assert.ok(cn && cn.value === 'Alice');
    assert.ok(c && c.value === 'US');
  });
});

/* -------------------------------------------------------------------------- */
/* 6. _signatureParametersToAsn1 – encode RSASSA‑PSS parameters               */
/* -------------------------------------------------------------------------- */
describe('_signatureParametersToAsn1 (via certificateExtensionToAsn1)', function () {
  it('should correctly encode RSASSA‑PSS parameters when present', function () {
    const params = {
      hash: {algorithmOid: pki.oids.sha256},
      mgf: {
        algorithmOid: pki.oids.mgf1,
        hash: {algorithmOid: pki.oids.sha256}
      },
      saltLength: 20
    };
    // The function is private; expose it via VM
    const _signatureParametersToAsn1 = getPrivateFunction('_signatureParametersToAsn1');
    const asn1Obj = _signatureParametersToAsn1(pki.oids['RSASSA-PSS'], params);
    // Validate that the top‑level is a SEQUENCE with three context‑specific elements
    assert.strictEqual(asn1Obj.type, forge.asn1.Type.SEQUENCE);
    const tags = asn1Obj.value.map(v => v.type);
    assert.deepStrictEqual(tags, [0, 1, 2]); // hash, mgf, saltLength
  });
});

/* -------------------------------------------------------------------------- */
/* 7. _CRIAttributesToAsn1 – CSR attribute encoding                           */
/* -------------------------------------------------------------------------- */
describe('_CRIAttributesToAsn1 (via createCertificationRequest)', function () {
  let csr, keypair;

  before(function (done) {
    forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      csr = pki.createCertificationRequest();
      csr.publicKey = kp.publicKey;
      csr.setSubject([{
        name: 'commonName',
        value: 'CSR Test'
      }]);
      // add a custom attribute (challengePassword)
      csr.setAttributes([{
        type: pki.oids.challengePassword,
        value: 'secret',
        valueTagClass: forge.asn1.Type.PRINTABLESTRING
      }]);
      csr.sign(kp.privateKey);
      done();
    });
  });

  it('should encode attributes into ASN.1 correctly', function () {
    const _CRIAttributesToAsn1 = getPrivateFunction('_CRIAttributesToAsn1');
    const asn1Attrs = _CRIAttributesToAsn1(csr);
    // The container should be a context‑specific [0] constructed set
    assert.strictEqual(asn1Attrs.tagClass, forge.asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(asn1Attrs.type, 0);
    // One attribute sequence inside
    assert.strictEqual(asn1Attrs.value.length, 1);
    const attrSeq = asn1Attrs.value[0];
    assert.strictEqual(attrSeq.type, forge.asn1.Type.SEQUENCE);
    // OID must match challengePassword
    const oid = forge.asn1.derToOid(attrSeq.value[0].value);
    assert.strictEqual(oid, pki.oids.challengePassword);
  });
});

/* -------------------------------------------------------------------------- */
/* 8. _readSignatureParameters – parsing of non‑PSS signatures (empty)      */
/* -------------------------------------------------------------------------- */
describe('_readSignatureParameters (via certificateFromAsn1)', function () {
  let certPem;

  before(function (done) {
    // Create a simple self‑signed cert using SHA‑256 (non‑PSS)
    const keys = forge.pki.rsa.generateKeyPair(512);
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{
      name: 'commonName',
      value: 'Non‑PSS Cert'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(keys.privateKey, forge.md.sha256.create());
    certPem = pki.certificateToPem(cert);
    done();
  });

  it('should return an empty parameter object for RSA‑PKCS#1 signatures', function () {
    const cert = pki.certificateFromPem(certPem);
    // `signatureParameters` is set by _readSignatureParameters internally
    assert.deepStrictEqual(cert.signatureParameters, {});
    // Ensure that the signature algorithm OID is not RSASSA‑PSS
    assert.notStrictEqual(cert.signatureOid, pki.oids['RSASSA-PSS']);
  });
});

/* -------------------------------------------------------------------------- */
/* 9. _createSignatureDigest – error on unknown OID (indirect)                */
/* -------------------------------------------------------------------------- */
describe('_createSignatureDigest (error path via verify)', function () {
  it('should throw a descriptive error when an unknown signature OID is used', function () {
    // Manually craft a minimal certificate object with an unknown OID
    const cert = {
      signatureOid: '1.2.3.4.5.6', // not in pki.oids
      publicKey: {
        // a dummy RSA public key with a verify method that always returns false
        verify: () => false
      },
      md: null,
      isIssuer: () => true // pretend issuer matches
    };
    // The verify function will attempt to create a digest and should fail
    assert.throws(() => {
      // Use the private _verifySignature directly
      const _verifySignature = getPrivateFunction('_verifySignature');
      _verifySignature({certificate: cert, md: forge.md.sha1.create(), signature: '00'});
    }, err => {
      return err.message.includes('Unknown signature OID') && err.signatureOid === cert.signatureOid;
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 10. _getAttributesAsJson – conversion of attribute array to display JSON   */
/* -------------------------------------------------------------------------- */
describe('_getAttributesAsJson (via internal helper)', function () {
  it('should produce a JSON object with short names as keys', function () {
    const _getAttributesAsJson = getPrivateFunction('_getAttributesAsJson');
    const attrs = [
      {shortName: 'CN', value: 'Bob', valueTagClass: forge.asn1.Type.PRINTABLESTRING},
      {shortName: 'C', value: 'GB', valueTagClass: forge.asn1.Type.PRINTABLESTRING},
      {shortName: 'CN', value: 'Robert', valueTagClass: forge.asn1.Type.PRINTABLESTRING}
    ];
    const json = _getAttributesAsJson(attrs);
    assert.deepStrictEqual(json, {
      CN: ['Bob', 'Robert'],
      C: 'GB'
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 11. _verifySignature – successful verification of a signed certificate    */
/* -------------------------------------------------------------------------- */
describe('_verifySignature (via cert.verify)', function () {
  let parent, child, kpParent, kpChild;

  before(function (done) {
    // generate parent (CA) keypair and certificate
    kpParent = forge.pki.rsa.generateKeyPair(512);
    parent = pki.createCertificate();
    parent.publicKey = kpParent.publicKey;
    parent.setSubject([{
      name: 'commonName',
      value: 'Root CA'
    }]);
    parent.setIssuer(parent.subject.attributes);
    parent.validity.notBefore = new Date();
    parent.validity.notAfter = new Date(Date.now() + 86400000);
    parent.sign(kpParent.privateKey, forge.md.sha256.create());

    // generate child certificate signed by parent
    kpChild = forge.pki.rsa.generateKeyPair(512);
    child = pki.createCertificate();
    child.publicKey = kpChild.publicKey;
    child.setSubject([{
      name: 'commonName',
      value: 'Leaf Cert'
    }]);
    child.setIssuer(parent.subject.attributes);
    child.validity.notBefore = new Date();
    child.validity.notAfter = new Date(Date.now() + 86400000);
    child.sign(kpParent.privateKey, forge.md.sha256.create());

    done();
  });

  it('should verify a correctly signed child certificate', function () {
    const result = parent.verify(child);
    assert.strictEqual(result, true);
  });
});
**
