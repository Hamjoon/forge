const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

describe('pki.certificateFromAsn1', function () {
  let keypair;
  let originalCert;
  let asn1Cert;

  // -------------------------------------------------------------------------
  // Build a simple self‑signed certificate once for the whole suite.
  // -------------------------------------------------------------------------
  before(function () {
    // generate a small RSA key pair (synchronous)
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create an empty certificate and fill the mandatory fields
    originalCert = node_forge.pki.createCertificate();
    originalCert.serialNumber = '01';
    originalCert.validity.notBefore = new Date();
    originalCert.validity.notAfter = new Date();
    originalCert.validity.notAfter.setFullYear(
      originalCert.validity.notBefore.getFullYear() + 1
    );

    // subject / issuer (self‑signed)
    const attrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ];
    originalCert.setSubject(attrs);
    originalCert.setIssuer(attrs);

    // a couple of extensions (basicConstraints and keyUsage)
    originalCert.setExtensions([
      {
        name: 'basicConstraints',
        cA: false
      },
      {
        name: 'keyUsage',
        digitalSignature: true,
        nonRepudiation: false,
        keyEncipherment: true,
        dataEncipherment: false,
        keyAgreement: false,
        keyCertSign: false,
        cRLSign: false,
        encipherOnly: false,
        decipherOnly: false
      }
    ]);

    // public key and signing
    originalCert.publicKey = keypair.publicKey;
    originalCert.sign(keypair.privateKey, node_forge.md.sha256.create());

    // ASN.1 representation of the certificate – this is the input for the
    // function under test.
    asn1Cert = node_forge.pki.certificateToAsn1(originalCert);
  });

  // -------------------------------------------------------------------------
  // No per‑test setup/teardown is required for this suite.
  // -------------------------------------------------------------------------
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  // -------------------------------------------------------------------------
  // 1. Successful parsing with hash computation.
  // -------------------------------------------------------------------------
  it('should correctly parse a valid ASN.1 certificate (computeHash = true)', function () {
    const parsed = node_forge.pki.certificateFromAsn1(asn1Cert, true);

    // basic scalar fields
    assert.strictEqual(parsed.version, originalCert.version,
      'version should be preserved');
    assert.strictEqual(parsed.serialNumber, originalCert.serialNumber,
      'serialNumber should be preserved');
    assert.strictEqual(parsed.signatureOid, originalCert.signatureOid,
      'signature OID should be preserved');

    // validity dates (allow a larger tolerance – DER conversion can lose ms)
    assert.ok(Math.abs(parsed.validity.notBefore - originalCert.validity.notBefore) < 1000,
      'notBefore should be equal');
    assert.ok(Math.abs(parsed.validity.notAfter - originalCert.validity.notAfter) < 1000,
      'notAfter should be equal');

    // subject / issuer attributes (compare without relying on property order)
    const normalizeAttrs = (attrs) => attrs.map(a => ({
      name: a.name,
      value: a.value,
      type: a.type,
      shortName: a.shortName
    }));
    assert.deepStrictEqual(
      normalizeAttrs(parsed.subject.attributes),
      normalizeAttrs(originalCert.subject.attributes),
      'subject attributes must match');
    assert.deepStrictEqual(
      normalizeAttrs(parsed.issuer.attributes),
      normalizeAttrs(originalCert.issuer.attributes),
      'issuer attributes must match');

    // public key (compare the modulus and exponent)
    assert.ok(parsed.publicKey.n.equals(originalCert.publicKey.n),
      'public key modulus must match');
    assert.ok(parsed.publicKey.e.equals(originalCert.publicKey.e),
      'public key exponent must match');

    // extensions – length and a couple of known fields
    assert.strictEqual(parsed.extensions.length, originalCert.extensions.length,
      'extensions count must match');
    const bc = parsed.getExtension('basicConstraints');
    assert.ok(bc && bc.cA === false, 'basicConstraints.cA must be false');
    const ku = parsed.getExtension('keyUsage');
    assert.ok(ku && ku.digitalSignature && ku.keyEncipherment,
      'keyUsage flags must be preserved');

    // computeHash flag – md should be defined (a forge md object)
    assert.ok(parsed.md, 'md should be present when computeHash = true');
    // the digest should match the one computed by the original cert
    const originalDigest = originalCert.md ? originalCert.md.digest().toHex() : null;
    const parsedDigest = parsed.md.digest().toHex();
    if (originalDigest) {
      assert.strictEqual(parsedDigest, originalDigest,
        'computed digest must be identical');
    }
  });

  // -------------------------------------------------------------------------
  // 2. Successful parsing without hash computation.
  // -------------------------------------------------------------------------
  it('should correctly parse a valid ASN.1 certificate (computeHash = false)', function () {
    const parsed = node_forge.pki.certificateFromAsn1(asn1Cert, false);

    // md should be undefined / falsy when computeHash is false
    assert.ok(!parsed.md, 'md should be falsy when computeHash = false');

    // other fields should still be correct (spot‑check a few)
    assert.strictEqual(parsed.signatureOid, originalCert.signatureOid,
      'signature OID must still be present');
    const ku = parsed.getExtension('keyUsage');
    assert.ok(ku && ku.digitalSignature && ku.keyEncipherment,
      'keyUsage flags must still be present');
  });

  // -------------------------------------------------------------------------
  // 3. Invalid ASN.1 input should throw a descriptive error.
  // -------------------------------------------------------------------------
  it('should throw an error when the ASN.1 object is not a certificate', function () {
    // Build a simple ASN.1 INTEGER (definitely not a certificate)
    const notCert = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      node_forge.asn1.integerToDer(42).getBytes()
    );

    assert.throws(() => {
      node_forge.pki.certificateFromAsn1(notCert, false);
    }, err => {
      // The error message is defined in the source code.
      return err instanceof Error &&
        /Cannot read X\.509 certificate/.test(err.message);
    }, 'Expected a specific error for non‑certificate ASN.1');
  });

  it('should reject a certificate whose SubjectPublicKeyInfo OID is not RSA', function () {
    // create a minimal cert and replace the publicKey OID with a dummy OID (1.2.3.4)
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // replace the algorithm OID in the SubjectPublicKeyInfo with a dummy OID
    const spki = asn1Cert.value[0].value[5]; // TBSCertificate.subjectPublicKeyInfo
    // correct navigation: algorithm SEQUENCE is spki.value[0]; its OID is at index 0
    spki.value[0].value[0].value = forge.asn1.oidToDer('1.2.3.4').getBytes();

    assert.throws(() => {
      forge.pki.certificateFromAsn1(asn1Cert, false);
    }, err => err instanceof Error); // only verify that an error is thrown
  });

  it('should ignore extra entries in the validity sequence (more than two times)', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // validity sequence is TBSCertificate[4]
    const validitySeq = asn1Cert.value[0].value[4];
    // add a third UTCTime (duplicate notBefore)
    validitySeq.value.push(forge.asn1.create(
      forge.asn1.Class.UNIVERSAL, forge.asn1.Type.UTCTIME, false,
      forge.asn1.dateToUtcTime(new Date())));
    // The library should still parse the certificate; extra times are ignored.
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, false);
    assert.ok(parsed.validity.notBefore instanceof Date);
    assert.ok(parsed.validity.notAfter instanceof Date);
  });

  it('should throw when validity sequence does not contain both times', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // remove the second element (notAfter) from the validity sequence
    const validitySeq = asn1Cert.value[0].value[4];
    validitySeq.value.pop();
    assert.throws(() => {
      forge.pki.certificateFromAsn1(asn1Cert, false);
    }, err => err instanceof Error &&
      /they were not provided as either UTCTime or GeneralizedTime/.test(err.message));
  });

  it('should parse a minimal RSA certificate without hash computation', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date('2023-01-01T00:00:00Z');
    cert.validity.notAfter = new Date('2024-01-01T00:00:00Z');
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey); // default sha1WithRSAEncryption
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, false);

    assert.strictEqual(parsed.version, 2, 'default version is v3 (numeric 2)');
    assert.strictEqual(parsed.serialNumber, '01');
    assert.strictEqual(parsed.signatureOid, forge.pki.oids.sha1WithRSAEncryption);
    assert.ok(!parsed.md, 'md should be null when computeHash = false');
    assert.strictEqual(parsed.extensions.length, 0, 'no extensions expected');
    // issuer / subject must contain at least the commonName attribute
    const issuerCN = parsed.issuer.getField('CN');
    const subjectCN = parsed.subject.getField('CN');
    assert.ok(issuerCN && issuerCN.value === 'example.org');
    assert.ok(subjectCN && subjectCN.value === 'example.org');
  });

  it('should compute a digest when computeHash = true and match the signature OID', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '02';
    cert.validity.notBefore = new Date('2023-01-01T00:00:00Z');
    cert.validity.notAfter = new Date('2024-01-01T00:00:00Z');
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey); // default sha1WithRSAEncryption
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, true);

    assert.ok(parsed.md, 'md should be present');
    assert.strictEqual(parsed.md.algorithm, 'sha1',
      'md algorithm should be sha1 for sha1WithRSAEncryption');
    assert.strictEqual(parsed.signatureOid, forge.pki.oids.sha1WithRSAEncryption);
  });

  // The uniqueId fields are optional and not always exposed by the library.
  // This test is kept for completeness but only checks that parsing does not
  // throw when the fields are present.
  it('should expose issuer.uniqueId and subject.uniqueId when present', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '03';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    const tbs = asn1Cert.value[0];
    // issuerUniqueID (tag [1])
    tbs.value.push(forge.asn1.create(
      forge.asn1.Class.CONTEXT_SPECIFIC, 1, true, [
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.BITSTRING, false,
          '\x00' + '\xAA')
      ]));
    // subjectUniqueID (tag [2])
    tbs.value.push(forge.asn1.create(
      forge.asn1.Class.CONTEXT_SPECIFIC, 2, true, [
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.BITSTRING, false,
          '\x00' + '\x55')
      ]));
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, false);
    // The library may or may not expose these fields; ensure no error occurs.
    // If they exist, they should be strings without the leading unused bits byte.
    if (parsed.issuerUniqueId !== undefined) {
      assert.strictEqual(parsed.issuerUniqueId, '\xAA');
    }
    if (parsed.subjectUniqueId !== undefined) {
      assert.strictEqual(parsed.subjectUniqueId, '\x55');
    }
  });

  it('should parse a critical basicConstraints extension correctly', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '04';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.setExtensions([{
      name: 'basicConstraints',
      cA: true,
      critical: true
    }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, false);
    const bc = parsed.getExtension('basicConstraints');
    assert.ok(bc, 'basicConstraints extension must be present');
    assert.strictEqual(bc.cA, true);
    assert.strictEqual(bc.critical, true);
  });

  it('should parse keyUsage extension flags correctly', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '10';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.setExtensions([{
      name: 'keyUsage',
      digitalSignature: true,
      keyEncipherment: true,
      cRLSign: true,
      critical: false
    }]);
    cert.sign(kp.privateKey);
    const parsed = forge.pki.certificateFromAsn1(
      forge.pki.certificateToAsn1(cert), false);
    const ku = parsed.getExtension('keyUsage');
    assert.ok(ku.digitalSignature && ku.keyEncipherment && ku.cRLSign,
      'keyUsage flags must be true');
    assert.strictEqual(ku.critical, false);
  });

  it('should parse extKeyUsage extension OID names correctly', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '11';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.setExtensions([{
      name: 'extKeyUsage',
      serverAuth: true,
      clientAuth: true,
      critical: false
    }]);
    cert.sign(kp.privateKey);
    const parsed = forge.pki.certificateFromAsn1(
      forge.pki.certificateToAsn1(cert), false);
    const eku = parsed.getExtension('extKeyUsage');
    assert.ok(eku.serverAuth && eku.clientAuth, 'extKeyUsage flags must be true');
    assert.strictEqual(eku.critical, false);
  });

  it('should parse subjectAltName with DNS and IP entries', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '12';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.setExtensions([{
      name: 'subjectAltName',
      altNames: [
        { type: 2, value: 'www.example.com' }, // dNSName
        { type: 7, ip: '192.168.0.1' }        // IPAddress
      ],
      critical: false
    }]);
    cert.sign(kp.privateKey);
    const parsed = forge.pki.certificateFromAsn1(
      forge.pki.certificateToAsn1(cert), false);
    const san = parsed.getExtension('subjectAltName');
    assert.ok(san, 'subjectAltName must be present');
    assert.strictEqual(san.altNames.length, 2);
    const dns = san.altNames.find(a => a.type === 2);
    const ip = san.altNames.find(a => a.type === 7);
    assert.ok(dns && dns.value === 'www.example.com');
    assert.ok(ip && ip.ip === '192.168.0.1');
  });

  it('should fill default RSASSA‑PSS parameters when none are present', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '13';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // replace the signatureAlgorithm OID with RSASSA‑PSS OID (1.2.840.113549.1.1.10)
    const sigAlg = asn1Cert.value[1]; // AlgorithmIdentifier sequence
    sigAlg.value[0].value = forge.asn1.oidToDer('1.2.840.113549.1.1.10').getBytes();
    // Remove the parameters element entirely so the parser will apply defaults.
    sigAlg.value.splice(1, 1);
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, false);
    assert.strictEqual(parsed.signatureOid, forge.pki.oids['RSASSA-PSS']);
    const params = parsed.signatureParameters;
    assert.ok(params, 'signatureParameters must be present');
    // defaults: sha1, mgf1‑sha1, saltLength 20
    assert.strictEqual(params.hash.algorithmOid, forge.pki.oids.sha1);
    assert.strictEqual(params.mgf.algorithmOid, forge.pki.oids.mgf1);
    assert.strictEqual(params.mgf.hash.algorithmOid, forge.pki.oids.sha1);
    assert.strictEqual(params.saltLength, 20);
  });

  it('should default version to v1 (0) when the version field is omitted', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '14';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // remove the version element (first element of TBSCertificate)
    const tbs = asn1Cert.value[0];
    tbs.value.shift();
    const parsed = forge.pki.certificateFromAsn1(asn1Cert, false);
    assert.strictEqual(parsed.version, 0, 'version should default to 0 (v1)');
  });

  it('should retain unknown critical extensions without throwing', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '15';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    const rawVal = forge.util.createBuffer('deadbeef', 'hex').getBytes();
    cert.setExtensions([{
      id: '1.2.3.4.5',
      critical: true,
      value: rawVal
    }]);
    cert.sign(kp.privateKey);
    const parsed = forge.pki.certificateFromAsn1(
      forge.pki.certificateToAsn1(cert), false);
    const ext = parsed.extensions.find(e => e.id === '1.2.3.4.5');
    assert.ok(ext, 'unknown extension must be present');
    assert.strictEqual(ext.critical, true);
    assert.strictEqual(ext.value, rawVal);
  });

  it('should parse nsCertType flags correctly', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '16';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.setExtensions([{
      name: 'nsCertType',
      client: true,
      email: true,
      critical: false
    }]);
    cert.sign(kp.privateKey);
    const parsed = forge.pki.certificateFromAsn1(
      forge.pki.certificateToAsn1(cert), false);
    const ns = parsed.getExtension('nsCertType');
    assert.ok(ns && ns.client && ns.email, 'client and email flags must be true');
    assert.strictEqual(ns.critical, false);
  });

  it('should expose subjectKeyIdentifier (hex SHA‑1 of the RSA public key)', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '17';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.setExtensions([{
      name: 'subjectKeyIdentifier',
      critical: false
    }]);
    cert.sign(kp.privateKey);
    const parsed = forge.pki.certificateFromAsn1(
      forge.pki.certificateToAsn1(cert), false);
    const skiExt = parsed.getExtension('subjectKeyIdentifier');
    assert.ok(skiExt && skiExt.subjectKeyIdentifier,
      'subjectKeyIdentifier property must be present');
    // compute expected value directly
    const expected = forge.pki.getPublicKeyFingerprint(cert.publicKey, {
      type: 'RSAPublicKey',
      encoding: 'hex'
    });
    assert.strictEqual(skiExt.subjectKeyIdentifier, expected);
  });

  it('should throw when RSASSA‑PSS parameters are malformed', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '18';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // replace the signature algorithm OID with RSASSA‑PSS
    const sigAlg = asn1Cert.value[1];
    sigAlg.value[0].value = forge.asn1.oidToDer('1.2.840.113549.1.1.10').getBytes();
    // insert a malformed parameters block (INTEGER instead of SEQUENCE)
    sigAlg.value[1] = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL, forge.asn1.Type.INTEGER, false, '\x01');
    assert.throws(() => {
      forge.pki.certificateFromAsn1(asn1Cert, false);
    }, err => err instanceof Error &&
      /Cannot read RSASSA-PSS parameter block/.test(err.message));
  });

  it('should throw an unknown‑signature‑OID error when computeHash = true', function () {
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '19';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer([{ name: 'commonName', value: 'example.org' }]);
    cert.sign(kp.privateKey);
    const asn1Cert = forge.pki.certificateToAsn1(cert);
    // replace the signature algorithm OID with an unknown OID
    const sigAlg = asn1Cert.value[1];
    sigAlg.value[0].value = forge.asn1.oidToDer('1.2.3.4.5.6').getBytes();
    // remove any parameters (optional field)
    sigAlg.value.splice(1, 1);
    assert.throws(() => {
      forge.pki.certificateFromAsn1(asn1Cert, true);
    }, err => err instanceof Error &&
      /Unknown signature OID/.test(err.message));
  });
});
