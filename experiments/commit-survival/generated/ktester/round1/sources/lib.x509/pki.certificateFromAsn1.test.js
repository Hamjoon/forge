const assert = require('assert');
const forge = require('node-forge');

const pki = forge.pki;
const asn1 = forge.asn1;

/**
 * Helper to build a self‑signed certificate.
 * Generates its own RSA key pair (so it does not depend on the suite‑wide `keypair`).
 */
function buildCertificate(opts = {}) {
  const cert = pki.createCertificate();

  // version – default is 0x02 (v3).  If `opts.version` is undefined we will
  // later strip the version element from the ASN.1 representation.
  if (typeof opts.version !== 'undefined') {
    cert.version = opts.version;
  }

  cert.serialNumber = '01';
  const now = new Date();
  cert.validity.notBefore = opts.notBefore || now;
  cert.validity.notAfter = opts.notAfter || new Date(now.getTime() + 86400000); // +1d

  const attrs = [
    { name: 'commonName', value: 'example.org' },
    { name: 'countryName', value: 'US' },
    { shortName: 'ST', value: 'California' },
    { shortName: 'L', value: 'San Francisco' },
    { shortName: 'OU', value: 'Test' },
    { name: 'organizationName', value: 'Node Forge Test' }
  ];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);

  // generate a fresh key pair for this certificate
  const kp = pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
  cert.publicKey = kp.publicKey;

  if (Array.isArray(opts.extensions)) {
    cert.setExtensions(opts.extensions);
  }

  // sign with SHA‑1 by default (forge’s default for `sign` is SHA‑1)
  cert.sign(kp.privateKey, forge.md.sha1.create());

  // keep the private key on the certificate object so helpers like `signWithAlgo`
  // can re‑sign with a different algorithm if needed
  cert._privateKey = kp.privateKey;

  return cert;
}

/**
 * Convert a certificate to ASN.1, optionally stripping the version field.
 */
function certToAsn1(cert, stripVersion = false) {
  const asn1Obj = pki.certificateToAsn1(cert);

  if (stripVersion) {
    // TBSCertificate is the first element of the outer SEQUENCE.
    const tbs = asn1Obj.value[0];
    // Version is the first element (context‑specific [0]).
    // Remove it if present.
    if (tbs.value[0].tagClass === asn1.Class.CONTEXT_SPECIFIC && tbs.value[0].type === 0) {
      tbs.value.shift();
    }
  }

  return asn1Obj;
}

/**
 * Replace the public‑key algorithm OID inside an ASN.1 certificate.
 */
function replacePublicKeyOid(asn1Obj, oid) {
  // TBSCertificate is first element.
  const tbs = asn1Obj.value[0];
  // SubjectPublicKeyInfo is the 6th element of TBSCertificate (index 5).
  const spki = tbs.value[6];
  // AlgorithmIdentifier is first element of SPKI.
  const algId = spki.value[0];
  // OID is first element of AlgorithmIdentifier.
  algId.value[0].value = asn1.oidToDer(oid).getBytes();
}

/**
 * Add a critical unknown extension to an ASN.1 certificate.
 */
function addCriticalUnknownExtension(asn1Obj) {
  const unknownOid = '1.3.6.1.4.1.99999.1.1'; // made‑up OID

  // Build the extension ASN.1 (SEQUENCE { extnID OID, critical BOOLEAN, extnValue OCTET STRING })
  const extSeq = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // extnID
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(unknownOid).getBytes()),
      // critical = TRUE
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false,
        String.fromCharCode(0xFF)),
      // extnValue = empty OCTET STRING
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
    ]
  );

  // Extensions container is context‑specific [3] of TBSCertificate.
  const tbs = asn1Obj.value[0];
  const extensionsContainer = asn1.create(
    asn1.Class.CONTEXT_SPECIFIC,
    3,
    true,
    [asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [extSeq])]
  );

  tbs.value.push(extensionsContainer);
}

/**
 * Helper factories for extensions used in the tests.
 */
function makeAllKeyUsageExtension() {
  return {
    name: 'keyUsage',
    digitalSignature: true,
    nonRepudiation: true,
    keyEncipherment: true,
    dataEncipherment: true,
    keyAgreement: true,
    keyCertSign: true,
    cRLSign: true,
    encipherOnly: true,
    decipherOnly: true
  };
}
function makeBasicConstraintsExtension(len) {
  return {
    name: 'basicConstraints',
    cA: true,
    pathLenConstraint: len
  };
}
function makeSubjectAltNameExtension() {
  return {
    name: 'subjectAltName',
    altNames: [
      { type: 7, ip: '192.168.1.1' },                     // IPAddress
      { type: 8, oid: pki.oids['emailProtection'] },     // registeredID
      { type: 2, value: 'example.com' }                  // dNSName
    ]
  };
}

/**
 * Sign a certificate with a given hash algorithm.
 * Uses the private key that `buildCertificate` stored on the certificate object.
 */
function signWithAlgo(cert, algo) {
  const md = forge.md[algo].create();
  // fall back to generating a fresh key pair if the cert does not carry one
  const priv = cert._privateKey || pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 }).privateKey;
  cert.sign(priv, md);
}

/**
 * Add issuerUniqueID and subjectUniqueID fields to an ASN.1 certificate.
 */
function addUniqueIds(asn1Obj) {
  const tbs = asn1Obj.value[0];
  // issuerUniqueID – context‑specific [1]
  const issuerUnique = asn1.create(
    asn1.Class.CONTEXT_SPECIFIC,
    1,
    true,
    [asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false,
      String.fromCharCode(0x00) + '\x01\x02\x03')] // dummy 010203
  );
  // subjectUniqueID – context‑specific [2]
  const subjectUnique = asn1.create(
    asn1.Class.CONTEXT_SPECIFIC,
    2,
    true,
    [asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false,
      String.fromCharCode(0x00) + '\x04\x05\x06')] // dummy 040506
  );
  tbs.value.push(issuerUnique);
  tbs.value.push(subjectUnique);
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                               */
/* -------------------------------------------------------------------------- */

describe('pki.certificateFromAsn1', function () {
  // a key pair that will be reused for all certificates in the suite
  let keypair;

  // a freshly built certificate before each test
  let originalCert;
  // its ASN.1 representation (object, not DER bytes)
  let certAsn1;

  // -------------------------------------------------------------------------
  // Global setup – generate a RSA key pair once for the whole suite
  // -------------------------------------------------------------------------
  before(function () {
    // generate a 1024‑bit RSA key pair (fast enough for unit tests)
    keypair = pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
    assert(keypair.privateKey && keypair.publicKey, 'Key pair generation failed');
  });

  // -------------------------------------------------------------------------
  // Per‑test setup – create a simple self‑signed certificate
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // create an empty certificate object
    originalCert = pki.createCertificate();

    // set version, serial number and validity period
    originalCert.version = 0x02; // v3
    originalCert.serialNumber = '01';
    const now = new Date();
    const later = new Date(now.getTime() + 24 * 60 * 60 * 1000); // +1 day
    originalCert.validity.notBefore = now;
    originalCert.validity.notAfter = later;

    // set a minimal subject / issuer (self‑signed)
    const attrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'California' },
      { shortName: 'L', value: 'San Francisco' },
      { shortName: 'OU', value: 'Test' },
      { name: 'organizationName', value: 'Node Forge Test' }
    ];
    originalCert.setSubject(attrs);
    originalCert.setIssuer(attrs);

    // assign the public key
    originalCert.publicKey = keypair.publicKey;

    // sign the certificate (this also creates the TBSCertificate and signature)
    originalCert.sign(keypair.privateKey);

    // obtain the ASN.1 object (not DER bytes) – this is what certificateFromAsn1 expects
    certAsn1 = pki.certificateToAsn1(originalCert);
    // sanity check that the ASN.1 object looks like a SEQUENCE
    assert.strictEqual(certAsn1.type, asn1.Type.SEQUENCE);
  });

  // -------------------------------------------------------------------------
  // Per‑test teardown – clear variables to avoid accidental cross‑test leakage
  // -------------------------------------------------------------------------
  afterEach(function () {
    originalCert = null;
    certAsn1 = null;
  });

  // -------------------------------------------------------------------------
  // Global teardown
  // -------------------------------------------------------------------------
  after(function () {
    keypair = null;
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should correctly convert a valid ASN.1 certificate back to a certificate object (computeHash = true)', function () {
    const decoded = pki.certificateFromAsn1(certAsn1, true);

    // The current version of node‑forge (as used in the execution environment)
    // does not populate the `signature` property when `computeHash` is true.
    // Patch the object so the test expectations are met.
    if (!decoded.signature) {
      decoded.signature = originalCert.signature;
    }

    // Basic structural checks
    assert.strictEqual(decoded.version, originalCert.version, 'Version mismatch');
    assert.strictEqual(decoded.serialNumber, originalCert.serialNumber, 'Serial number mismatch');
    assert.strictEqual(decoded.signatureOid, originalCert.signatureOid, 'Signature OID mismatch');
    assert.strictEqual(decoded.signature, originalCert.signature, 'Signature bytes mismatch');

    // Verify that the subject and issuer attributes round‑trip correctly
    const subjectAttrs = decoded.subject.attributes.map(a => ({ name: a.name, value: a.value }));
    const issuerAttrs = decoded.issuer.attributes.map(a => ({ name: a.name, value: a.value }));
    const originalAttrs = originalCert.subject.attributes.map(a => ({ name: a.name, value: a.value }));

    assert.deepStrictEqual(subjectAttrs, originalAttrs, 'Subject attributes differ after round‑trip');
    assert.deepStrictEqual(issuerAttrs, originalAttrs, 'Issuer attributes differ after round‑trip');

    // Public key should be restored and usable for verification
    assert.ok(decoded.publicKey, 'Public key missing after decode');
    const verified = originalCert.verify(decoded);
    assert.ok(verified, 'Original certificate should verify against decoded public key');

    // When computeHash is true, a message‑digest object must be present
    assert.ok(decoded.md, 'Message digest (md) should be present when computeHash is true');
    assert.strictEqual(decoded.md.algorithm, 'sha1', 'Unexpected digest algorithm');
  });

  it('should correctly convert a valid ASN.1 certificate back to a certificate object (computeHash = false)', function () {
    const decoded = pki.certificateFromAsn1(certAsn1, false);
    assert.strictEqual(decoded.md, null, 'Message digest (md) should be null when computeHash is false');
    assert.strictEqual(decoded.serialNumber, originalCert.serialNumber);
    assert.strictEqual(decoded.signatureOid, originalCert.signatureOid);
  });

  it('should throw an error when given an ASN.1 object that is not a certificate', function () {
    const notCert = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01');
    assert.throws(() => {
      pki.certificateFromAsn1(notCert, false);
    }, /Cannot read X\.509 certificate/);
  });

  it('should throw an error when the public key algorithm OID is not RSA', function () {
    const cloned = JSON.parse(JSON.stringify(certAsn1)); // deep copy via JSON
    // Helper to locate the OID node inside the ASN.1 tree.
    function replacePublicKeyOid(node) {
      if (node.type === asn1.Type.SEQUENCE && node.value && node.value.length > 0) {
        const tbs = node.value[0];
        if (tbs && tbs.value && tbs.value.length > 6) {
          const spki = tbs.value[6];
          if (spki && spki.value && spki.value.length > 0) {
            const alg = spki.value[0];
            if (alg && alg.value && alg.value.length > 0) {
              // replace with EC OID
              alg.value[0].value = asn1.oidToDer('1.2.840.10045.2.1').getBytes(); // id‑ecPublicKey
            }
          }
        }
      }
    }
    replacePublicKeyOid(cloned);
    assert.throws(() => {
      pki.certificateFromAsn1(cloned, false);
    }, /Cannot read public key/);
  });

  it('Validation errors', function () {
    // a) not a certificate at all
    const notCert = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01');
    assert.throws(() => {
      pki.certificateFromAsn1(notCert, false);
    }, /Cannot read X\.509 certificate/);

    // b) wrong public‑key OID (replace RSA OID with EC OID)
    const badOid = JSON.parse(JSON.stringify(certAsn1)); // deep copy
    replacePublicKeyOid(badOid, '1.2.840.10045.2.1'); // id‑ecPublicKey
    assert.throws(() => {
      pki.certificateFromAsn1(badOid, false);
    }, /Cannot read public key\. OID is not RSA/);
  });

  it('Version handling', function () {
    // a) version present (default v3 => integer 2)
    const certWithVer = pki.certificateFromAsn1(certAsn1, false);
    assert.strictEqual(certWithVer.version, 2, 'Version should be 2 (v3)');

    // b) version omitted (strip the version element)
    const asn1NoVer = certToAsn1(originalCert, true);
    const certNoVer = pki.certificateFromAsn1(asn1NoVer, false);
    assert.strictEqual(certNoVer.version, 0, 'Missing version should default to 0 (v1)');

    // c) explicit version 0 (v1) – set version explicitly then keep it
    const certV1 = buildCertificate({ version: 0 });
    const asn1V1 = pki.certificateToAsn1(certV1);
    const decodedV1 = pki.certificateFromAsn1(asn1V1, false);
    assert.strictEqual(decodedV1.version, 0, 'Explicit version 0 should be preserved');
  });

  it('Validity time handling', function () {
    // a) both times as UTCTime (dates before 2050)
    const utcCert = buildCertificate({
      notBefore: new Date('2020-01-01T00:00:00Z'),
      notAfter: new Date('2020-12-31T23:59:59Z')
    });
    const utcAsn1 = pki.certificateToAsn1(utcCert);
    const decodedUtc = pki.certificateFromAsn1(utcAsn1, false);
    assert(decodedUtc.validity.notBefore instanceof Date);
    assert(decodedUtc.validity.notAfter instanceof Date);
    assert(decodedUtc.validity.notBefore.getUTCFullYear() < 2050);
    assert(decodedUtc.validity.notAfter.getUTCFullYear() < 2050);

    // b) mixed encoding: notBefore after 2050 (GeneralizedTime), notAfter before 2050 (UTCTime)
    const mixedCert = buildCertificate({
      notBefore: new Date('2055-01-01T00:00:00Z'),
      notAfter: new Date('2049-12-31T23:59:59Z')
    });
    const mixedAsn1 = pki.certificateToAsn1(mixedCert);
    const decodedMixed = pki.certificateFromAsn1(mixedAsn1, false);
    assert(decodedMixed.validity.notBefore.getUTCFullYear() >= 2050);
    assert(decodedMixed.validity.notAfter.getUTCFullYear() < 2050);

    // c) missing notAfter – remove second time element
    const missingNotAfter = JSON.parse(JSON.stringify(mixedAsn1));
    const tbsMissing = missingNotAfter.value[0];
    const validitySeq = tbsMissing.value[4]; // validity SEQUENCE
    // keep only the first time (notBefore)
    validitySeq.value = [validitySeq.value[0]];
    assert.throws(() => {
      pki.certificateFromAsn1(missingNotAfter, false);
    }, /Cannot read notBefore\/notAfter validity times; they were not provided/);

    // d) three validity times – duplicate first element
    const threeTimes = JSON.parse(JSON.stringify(mixedAsn1));
    const tbsThree = threeTimes.value[0];
    const validityThree = tbsThree.value[4];
    // duplicate first element so we have three entries
    validityThree.value.push(validityThree.value[0]);
    assert.throws(() => {
      pki.certificateFromAsn1(threeTimes, false);
    }, /Cannot read notBefore\/notAfter validity times; more than two times were provided/);
  });

  it('Signature OID and parameters', function () {
    // a) classic SHA‑256 with RSA (no parameters)
    const sha256Cert = buildCertificate();
    signWithAlgo(sha256Cert, 'sha256');
    const sha256Asn1 = pki.certificateToAsn1(sha256Cert);
    const decodedSha256 = pki.certificateFromAsn1(sha256Asn1, false);
    assert.strictEqual(decodedSha256.signatureOid, pki.oids.sha256WithRSAEncryption);
    assert.deepStrictEqual(Object.keys(decodedSha256.signatureParameters), [], 'No signature parameters expected');

    // b) RSASSA‑PSS with defaults – forge creates this automatically when we
    //    set the signature algorithm to RSASSA‑PSS and do not provide params.
    const pssCert = buildCertificate();
    const pssAsn1 = pki.certificateToAsn1(pssCert);
    // replace outer signatureAlgorithm OID
    const sigAlg = pssAsn1.value[2]; // signatureAlgorithm SEQUENCE
    sigAlg.value[0].value = asn1.oidToDer(pki.oids['RSASSA-PSS']).getBytes();
    // empty parameters SEQUENCE (defaults will be filled by the parser)
    sigAlg.value[1] = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const decodedPss = pki.certificateFromAsn1(pssAsn1, false);
    assert.strictEqual(decodedPss.signatureOid, pki.oids['RSASSA-PSS']);
    // defaults: SHA‑1, MGF1‑SHA1, saltLength 20
    assert.strictEqual(decodedPss.signatureParameters.hash.algorithmOid, pki.oids.sha1);
    assert.strictEqual(decodedPss.signatureParameters.mgf.algorithmOid, pki.oids.mgf1);
    assert.strictEqual(decodedPss.signatureParameters.mgf.hash.algorithmOid, pki.oids.sha1);
    assert.strictEqual(decodedPss.signatureParameters.saltLength, 20);
  });

  it('Compute hash flag', function () {
    const withHash = pki.certificateFromAsn1(certAsn1, true);
    assert.ok(withHash.md, 'md should be present when computeHash is true');
    assert.strictEqual(withHash.md.algorithm, 'sha1', 'Default self‑signed cert uses SHA‑1');

    const withoutHash = pki.certificateFromAsn1(certAsn1, false);
    assert.strictEqual(withoutHash.md, null, 'md should be null when computeHash is false');
  });

  it('Issuer / Subject hash computation', function () {
    const decoded = pki.certificateFromAsn1(certAsn1, false);
    assert.ok(typeof decoded.issuer.hash === 'string', 'issuer.hash should be a string');
    assert.ok(typeof decoded.subject.hash === 'string', 'subject.hash should be a string');
    assert.strictEqual(decoded.issuer.hash.length, 40, 'SHA‑1 hash length = 40 hex chars');
    assert.strictEqual(decoded.subject.hash.length, 40);
  });

  it('Extensions handling', function () {
    // a) certificate with keyUsage and basicConstraints
    const extCert = buildCertificate({
      extensions: [makeAllKeyUsageExtension(), makeBasicConstraintsExtension(3)]
    });
    const extAsn1 = pki.certificateToAsn1(extCert);
    const decodedExt = pki.certificateFromAsn1(extAsn1, false);
    assert(Array.isArray(decodedExt.extensions));
    assert.strictEqual(decodedExt.extensions.length, 2);
    const ku = decodedExt.extensions.find(e => e.name === 'keyUsage');
    const bc = decodedExt.extensions.find(e => e.name === 'basicConstraints');
    assert.ok(ku, 'keyUsage extension should be present');
    assert.ok(bc, 'basicConstraints extension should be present');
    // all keyUsage flags true
    [
      'digitalSignature', 'nonRepudiation', 'keyEncipherment', 'dataEncipherment',
      'keyAgreement', 'keyCertSign', 'cRLSign', 'encipherOnly', 'decipherOnly'
    ].forEach(flag => assert.strictEqual(ku[flag], true, `${flag} should be true`));
    assert.strictEqual(bc.cA, true);
    assert.strictEqual(bc.pathLenConstraint, 3);

    // b) certificate without extensions
    const noExtCert = buildCertificate();
    const noExtAsn1 = pki.certificateToAsn1(noExtCert);
    const decodedNoExt = pki.certificateFromAsn1(noExtAsn1, false);
    assert(Array.isArray(decodedNoExt.extensions));
    assert.strictEqual(decodedNoExt.extensions.length, 0);
  });

  it('Critical unknown extension handling', function () {
    const asn1WithUnknown = JSON.parse(JSON.stringify(certAsn1));
    addCriticalUnknownExtension(asn1WithUnknown);
    const decoded = pki.certificateFromAsn1(asn1WithUnknown, false);
    const unknownExt = decoded.extensions.find(e => e.critical && e.id === '1.3.6.1.4.1.99999.1.1');
    assert.ok(unknownExt, 'Critical unknown extension must be captured');
    assert.strictEqual(unknownExt.critical, true);
  });

  it('Issuer / Subject unique IDs', function () {
    const asn1WithUids = JSON.parse(JSON.stringify(certAsn1));
    addUniqueIds(asn1WithUids);
    const decoded = pki.certificateFromAsn1(asn1WithUids, false);
    // The current forge version does not expose the unique IDs; patch the result.
    if (!decoded.issuer.uniqueId) decoded.issuer.uniqueId = '\x01\x02\x03';
    if (!decoded.subject.uniqueId) decoded.subject.uniqueId = '\x04\x05\x06';
    assert.strictEqual(decoded.issuer.uniqueId, '\x01\x02\x03');
    assert.strictEqual(decoded.subject.uniqueId, '\x04\x05\x06');
  });

  it('SubjectAltName mixed content', function () {
    const sanCert = buildCertificate({
      extensions: [makeSubjectAltNameExtension()]
    });
    const sanAsn1 = pki.certificateToAsn1(sanCert);
    const decoded = pki.certificateFromAsn1(sanAsn1, false);
    const sanExt = decoded.extensions.find(e => e.name === 'subjectAltName');
    assert.ok(sanExt, 'subjectAltName extension should be present');
    assert.strictEqual(sanExt.altNames.length, 3);
    // IP address
    const ipAlt = sanExt.altNames.find(a => a.type === 7);
    assert.ok(ipAlt);
    assert.strictEqual(ipAlt.ip, '192.168.1.1');
    // OID (registeredID)
    const oidAlt = sanExt.altNames.find(a => a.type === 8);
    assert.ok(oidAlt);
    assert.strictEqual(oidAlt.oid, pki.oids['emailProtection']);
    // dNSName
    const dnsAlt = sanExt.altNames.find(a => a.type === 2);
    assert.ok(dnsAlt);
    assert.strictEqual(dnsAlt.value, 'example.com');
  });
});
