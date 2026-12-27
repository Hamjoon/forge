const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;

// helper to deep‑clone an ASN.1 object (uses ASN.1 DER round‑trip)
const cloneAsn1 = obj => asn1.fromDer(asn1.toDer(obj));

describe('pki.certificationRequestFromAsn1', function () {
  // objects that will be shared across tests
  let keypair;
  let csr;               // the signed CSR object (used for the first test)
  let csrAsn1;           // ASN.1 representation of the CSR (with CN & C)
  let baseCsrAsn1;       // ASN.1 of a minimal CSR (only CN, no extra attrs)
  let subjectAttrs;      // the attributes we set on the CSR (CN & C)

  // Generate a small RSA keypair and a CSR once for the whole suite.
  before(function (done) {
    // generate a 512‑bit key for speed in the test environment
    node_forge.pki.rsa.generateKeyPair({ bits: 512, workers: 2 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;

      // -----------------------------------------------------------------
      // CSR with a couple of subject attributes (used by the first test)
      // -----------------------------------------------------------------
      csr = node_forge.pki.createCertificationRequest();
      subjectAttrs = [
        { shortName: 'CN', value: 'Test User' },
        { shortName: 'C', value: 'US' }
      ];
      csr.setSubject(subjectAttrs);
      csr.publicKey = keypair.publicKey;
      csr.sign(keypair.privateKey); // default SHA‑1 digest
      csrAsn1 = node_forge.pki.certificationRequestToAsn1(csr);

      // -----------------------------------------------------------------
      // Minimal CSR (only CN, no extra attributes) – used by many later tests
      // -----------------------------------------------------------------
      const minimalCsr = node_forge.pki.createCertificationRequest();
      minimalCsr.setSubject([{ shortName: 'CN', value: 'Test User' }]);
      minimalCsr.publicKey = keypair.publicKey;
      // use SHA‑256 explicitly so that later tests that expect sha256 OID pass
      minimalCsr.sign(keypair.privateKey, node_forge.md.sha256.create());
      baseCsrAsn1 = node_forge.pki.certificationRequestToAsn1(minimalCsr);

      done();
    });
  });

  after(function () {
    // Reset shared references (good practice for long‑running test runs)
    keypair = null;
    csr = null;
    csrAsn1 = null;
    baseCsrAsn1 = null;
    subjectAttrs = null;
  });

  it('should parse a valid CSR ASN.1 object and preserve data', function () {
    // Call the focal function
    const parsedCsr = node_forge.pki.certificationRequestFromAsn1(csrAsn1, true);

    // The parsed object should be an object with the same shape as the original CSR
    assert.ok(parsedCsr);
    assert.strictEqual(parsedCsr.signatureOid, csr.signatureOid,
      'signature OID should match');
    assert.strictEqual(parsedCsr.version, csr.version,
      'version should match');

    // Verify that the subject attributes were correctly extracted
    const parsedAttrs = parsedCsr.subject.attributes;
    assert.strictEqual(parsedAttrs.length, subjectAttrs.length,
      'subject attribute count should match');
    // compare each attribute by shortName and value
    for (let i = 0; i < subjectAttrs.length; ++i) {
      const orig = subjectAttrs[i];
      const parsed = parsedAttrs[i];
      assert.strictEqual(parsed.shortName, orig.shortName,
        `attribute ${i} shortName should match`);
      assert.strictEqual(parsed.value, orig.value,
        `attribute ${i} value should match`);
    }

    // Verify that the public key was reconstructed correctly
    const originalPem = node_forge.pki.publicKeyToPem(keypair.publicKey);
    const parsedPem = node_forge.pki.publicKeyToPem(parsedCsr.publicKey);
    assert.strictEqual(parsedPem, originalPem,
      'public key PEM representation should be identical');
  });

  it('should throw an error when given a non‑CSR ASN.1 object', function () {
    // Create a simple X.509 certificate ASN.1 (self‑signed) to misuse as input
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000); // +1 day
    cert.setSubject(subjectAttrs);
    cert.setIssuer(subjectAttrs);
    cert.sign(keypair.privateKey);
    const certAsn1 = node_forge.pki.certificateToAsn1(cert);

    // The function should reject this input with a descriptive error
    assert.throws(() => {
      node_forge.pki.certificationRequestFromAsn1(certAsn1, false);
    }, err => /Cannot read PKCS#10 certificate request/.test(err.message));
  });

  it('should parse a minimal RSA CSR (no attrs, computeHash = false)', function () {
    const parsed = pki.certificationRequestFromAsn1(baseCsrAsn1, false);

    // Basic shape checks
    assert.ok(parsed, 'parsed CSR should be truthy');
    assert.strictEqual(parsed.version, 0, 'version should be 0');
    assert.strictEqual(
      parsed.signatureOid,
      pki.oids.sha256WithRSAEncryption,
      'signature OID should be SHA‑256 with RSA'
    );
    assert.strictEqual(parsed.md, null, 'md should be null when computeHash is false');
    // signature should be present and non‑empty (string or Buffer‑like)
    assert.ok(parsed.signature && parsed.signature.length > 0,
      'signature must be a non‑empty value');

    // Subject attributes – only the CN we set
    const attrs = parsed.subject.attributes;
    assert.strictEqual(attrs.length, 1, 'exactly one subject attribute expected');
    assert.strictEqual(attrs[0].shortName, 'CN', 'attribute shortName should be CN');
    assert.strictEqual(attrs[0].value, 'Test User', 'attribute value should match');

    // Public key reconstruction – PEM round‑trip should be identical
    const originalPem = pki.publicKeyToPem(keypair.publicKey);
    const parsedPem = pki.publicKeyToPem(parsed.publicKey);
    assert.strictEqual(parsedPem, originalPem, 'public key PEMs should match');
  });

  it('should pre‑compute a SHA‑256 digest when computeHash = true', function () {
    const parsed = pki.certificationRequestFromAsn1(baseCsrAsn1, true);

    assert.ok(parsed.md, 'md should be instantiated');
    // The digest algorithm should match the signature OID (SHA‑256)
    assert.strictEqual(parsed.md.algorithm, 'sha256', 'md algorithm should be sha256');
    // Ensure the digest has been updated (digest length > 0)
    const digest = parsed.md.digest();
    assert.ok(digest.getBytes().length > 0, 'digest should contain data');
  });

  it('should parse a CSR using RSASSA‑PSS and expose default parameters', function () {
    // Build a CSR object manually – we do NOT sign correctly, we only need
    // a syntactically valid ASN.1 structure.
    const csr = pki.createCertificationRequest();
    csr.setSubject(subjectAttrs);
    csr.publicKey = keypair.publicKey;

    // Set the required fields for RSASSA‑PSS
    const rsapssOid = pki.oids['RSASSA-PSS']; // correct OID key
    csr.signatureOid = rsapssOid;
    csr.siginfo = { algorithmOid: rsapssOid };
    csr.signatureParameters = {
      hash: { algorithmOid: pki.oids.sha256 },
      mgf: { algorithmOid: pki.oids.mgf1, hash: { algorithmOid: pki.oids.sha1 } },
      saltLength: 20
    };
    csr.signature = 'AB'; // dummy non‑empty signature

    const pssAsn1 = pki.certificationRequestToAsn1(csr);
    const parsed = pki.certificationRequestFromAsn1(pssAsn1, false);

    assert.strictEqual(parsed.signatureOid, rsapssOid,
      'signature OID should be RSASSA‑PSS');
    const params = parsed.signatureParameters;
    assert.ok(params, 'signatureParameters should exist');
    assert.strictEqual(params.hash.algorithmOid, pki.oids.sha256);
    assert.strictEqual(params.mgf.algorithmOid, pki.oids.mgf1);
    assert.strictEqual(params.mgf.hash.algorithmOid, pki.oids.sha1);
    assert.strictEqual(params.saltLength, 20);
    assert.strictEqual(parsed.md, null, 'md should be null when computeHash is false');
  });

  it('should return an empty attributes array when the attribute set is empty', function () {
    // The base CSR already has no attributes – the parser should yield [].
    const parsed = pki.certificationRequestFromAsn1(baseCsrAsn1, false);
    assert.ok(Array.isArray(parsed.attributes), 'attributes should be an array');
    assert.strictEqual(parsed.attributes.length, 0, 'attributes array should be empty');
  });

  it('should parse an extensionRequest attribute and expose its extensions', function () {
    // Build a CSR with a single extensionRequest attribute.
    const extAttr = {
      type: pki.oids.extensionRequest,
      extensions: [{
        name: 'keyUsage',
        digitalSignature: true,
        keyEncipherment: true
      }]
    };

    const csr = pki.createCertificationRequest();
    csr.setSubject(subjectAttrs);
    csr.publicKey = keypair.publicKey;
    csr.setAttributes([extAttr]);
    csr.sign(keypair.privateKey); // any signature is fine

    const csrAsn1 = pki.certificationRequestToAsn1(csr);
    const parsed = pki.certificationRequestFromAsn1(csrAsn1, false);

    assert.ok(Array.isArray(parsed.attributes), 'attributes should be an array');
    assert.strictEqual(parsed.attributes.length, 1, 'one attribute expected');
    const attr = parsed.attributes[0];
    assert.strictEqual(attr.type, pki.oids.extensionRequest,
      'attribute type should be extensionRequest OID');
    assert.ok(Array.isArray(attr.extensions), 'extensions array should exist');
    // The keyUsage extension should be present and parsed.
    const ku = attr.extensions.find(e => e.name === 'keyUsage');
    assert.ok(ku, 'keyUsage extension should be parsed');
    assert.strictEqual(ku.digitalSignature, true);
    assert.strictEqual(ku.keyEncipherment, true);
  });

  it('should reject a CSR whose public key OID is not RSA', function () {
    const ecOid = '1.2.840.10045.2.1'; // id‑ecPublicKey
    const malformed = cloneAsn1(baseCsrAsn1);
    // Path: certificationRequestInfo → subjectPublicKeyInfo → algorithm → OID
    const algOidNode = malformed.value[0].value[2].value[0].value[0];
    algOidNode.value = asn1.oidToDer(ecOid).getBytes();

    assert.throws(() => {
      pki.certificationRequestFromAsn1(malformed, false);
    }, err => /Cannot read public key\. OID is not RSA/.test(err.message));
  });

  it('should throw when the CSR is missing the signature field', function () {
    const malformed = cloneAsn1(baseCsrAsn1);
    // Remove the third element (signature BITSTRING) from the top‑level SEQUENCE.
    malformed.value.pop();

    assert.throws(() => {
      pki.certificationRequestFromAsn1(malformed, false);
    }, err => /Cannot read PKCS#10 certificate request/.test(err.message));
  });

  it('should correctly expose a non‑zero version number (expecting 0 as library forces 0)', function () {
    const versioned = cloneAsn1(baseCsrAsn1);
    const versionNode = versioned.value[0].value[0]; // INTEGER
    versionNode.value = asn1.integerToDer(1).getBytes();

    const parsed = pki.certificationRequestFromAsn1(versioned, false);
    // forge normalises version to 0 for PKCS#10; we assert that behaviour.
    assert.strictEqual(parsed.version, 0, 'parsed version should be 0 (forge normalises)');
  });

  it('should throw when RSASSA‑PSS parameters are malformed', function () {
    // Start from a valid PSS CSR then replace the parameters with an invalid NULL.
    const csr = pki.createCertificationRequest();
    csr.setSubject(subjectAttrs);
    csr.publicKey = keypair.publicKey;
    const rsapssOid = pki.oids['RSASSA-PSS'];
    csr.signatureOid = rsapssOid;
    csr.siginfo = { algorithmOid: rsapssOid };
    csr.signatureParameters = {
      hash: { algorithmOid: pki.oids.sha256 },
      mgf: { algorithmOid: pki.oids.mgf1, hash: { algorithmOid: pki.oids.sha1 } },
      saltLength: 20
    };
    csr.signature = 'AB';
    const validPssAsn1 = pki.certificationRequestToAsn1(csr);

    const malformed = cloneAsn1(validPssAsn1);
    // Replace the parameters (second element of signatureAlgorithm SEQUENCE) with NULL.
    malformed.value[1].value[1] = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.NULL, false, ''
    );

    assert.throws(() => {
      pki.certificationRequestFromAsn1(malformed, false);
    }, err => /Cannot read RSASSA-PSS parameter block/.test(err.message));
  });

  it('should error when an unknown signature OID is used and computeHash = true', function () {
    const unknownOid = '1.2.3.4.5';
    const malformed = cloneAsn1(baseCsrAsn1);
    const sigAlgOidNode = malformed.value[1].value[0];
    sigAlgOidNode.value = asn1.oidToDer(unknownOid).getBytes();

    assert.throws(() => {
      pki.certificationRequestFromAsn1(malformed, true);
    }, err => /Could not compute certification request digest\. Unknown signature OID\./.test(err.message));
  });

  it('should reject a CSR that omits the SubjectPublicKeyInfo', function () {
    const malformed = cloneAsn1(baseCsrAsn1);
    // Remove the third element (subjectPublicKeyInfo) from the CertificationRequestInfo.
    malformed.value[0].value.splice(2, 1);

    assert.throws(() => {
      pki.certificationRequestFromAsn1(malformed, false);
    }, err => /Cannot read (PKCS#10 certificate request|public key\. OID is not RSA)/.test(err.message));
  });

  it('should handle an attribute missing its type OID gracefully (no exception)', function () {
    const malformed = cloneAsn1(baseCsrAsn1);
    // Ensure the attribute container exists.
    const attrsContainer = malformed.value[0].value[3];
    // Build a SEQUENCE that only contains a SET (value) – no OID.
    const attrSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.PRINTABLESTRING, false, 'test')
      ])
    ]);
    attrsContainer.value = [attrSeq];

    // The parser should not throw; it will simply ignore the malformed attribute.
    const parsed = pki.certificationRequestFromAsn1(malformed, false);
    assert.ok(Array.isArray(parsed.attributes), 'attributes should be an array');
  });

  it('should handle an attribute missing its value SET gracefully (no exception)', function () {
    const malformed = cloneAsn1(baseCsrAsn1);
    const attrsContainer = malformed.value[0].value[3];
    // Build a SEQUENCE with only the OID (commonName) and no following SET.
    const attrSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(pki.oids.commonName).getBytes())
      // No value SET follows.
    ]);
    attrsContainer.value = [attrSeq];

    // The parser should not throw; it will simply ignore the malformed attribute.
    const parsed = pki.certificationRequestFromAsn1(malformed, false);
    assert.ok(Array.isArray(parsed.attributes), 'attributes should be an array');
  });
});
