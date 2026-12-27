const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.createCertificate', function () {
  // RSA key pair used for signing certificates in the tests
  let keyPair;

  // Helper to create a simple attribute (e.g., common name)
  function makeAttr(shortName, value) {
    return { shortName, value };
  }

  // Helper to set a 1‑year validity period on a certificate
  function setOneYearValidity(cert) {
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  }

  // Runs once before all tests – generate a small RSA key pair for speed
  before(function () {
    // generateKeyPair is synchronous when called without a callback
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(keyPair.privateKey && keyPair.publicKey, 'Key pair generation failed');
  });

  // Runs before each test – create a fresh certificate instance
  beforeEach(function () {
    this.cert = node_forge.pki.createCertificate();
  });

  // No special teardown required after each test
  afterEach(function () {
    // clear the reference to aid garbage collection
    delete this.cert;
  });

  // No global cleanup required
  after(function () {
    delete keyPair;
  });

  it('should create a certificate with default values', function () {
    const cert = this.cert;

    // version defaults to v3 (0x02)
    assert.strictEqual(cert.version, 0x02, 'Default version should be 2 (v3)');

    // default serial number is the string '00'
    assert.strictEqual(cert.serialNumber, '00', 'Default serialNumber should be "00"');

    // validity should contain Date objects for notBefore and notAfter
    assert(cert.validity.notBefore instanceof Date, 'notBefore should be a Date');
    assert(cert.validity.notAfter instanceof Date, 'notAfter should be a Date');

    // issuer and subject should be empty but have helper methods
    assert.strictEqual(cert.issuer.attributes.length, 0, 'Issuer attributes should start empty');
    assert.strictEqual(cert.subject.attributes.length, 0, 'Subject attributes should start empty');
    assert.strictEqual(typeof cert.issuer.getField, 'function');
    assert.strictEqual(typeof cert.subject.getField, 'function');
  });

  it('should allow setting subject and issuer attributes', function () {
    const cert = this.cert;
    const subjectAttrs = [
      makeAttr('CN', 'Test Subject'),
      makeAttr('C', 'US')
    ];
    const issuerAttrs = [
      makeAttr('CN', 'Test Issuer'),
      makeAttr('O', 'Example Org')
    ];

    cert.setSubject(subjectAttrs);
    cert.setIssuer(issuerAttrs);

    // Verify that the attributes were stored and that missing fields were filled
    assert.strictEqual(cert.subject.attributes.length, 2);
    assert.strictEqual(cert.issuer.attributes.length, 2);

    // Short names should be resolved to OIDs and names
    const cnSubject = cert.subject.getField('CN');
    assert(cnSubject, 'Subject CN should be present');
    assert.strictEqual(cnSubject.value, 'Test Subject');

    const cnIssuer = cert.issuer.getField('CN');
    assert(cnIssuer, 'Issuer CN should be present');
    assert.strictEqual(cnIssuer.value, 'Test Issuer');
  });

  it('should add extensions, sign, and verify the certificate', function () {
    const cert = this.cert;

    // Set minimal subject/issuer so that signing works (self‑signed)
    cert.setSubject([makeAttr('CN', 'Leaf')]);
    cert.setIssuer([makeAttr('CN', 'Leaf')]); // issuer must match subject for self‑signed

    // Add a basic keyUsage extension (required for CA certificates)
    const keyUsageExt = {
      name: 'keyUsage',
      digitalSignature: true,
      keyEncipherment: true,
      critical: true
    };
    cert.setExtensions([keyUsageExt]);

    // Set a valid time window
    setOneYearValidity(cert);

    // Assign the public key that will be embedded in the certificate
    cert.publicKey = keyPair.publicKey;

    // Sign with the private key (using default SHA-1 digest)
    cert.sign(keyPair.privateKey);

    // After signing, signatureOid and signature should be present
    assert(cert.signatureOid, 'signatureOid should be set after signing');
    assert(cert.signature, 'signature should be set after signing');

    // Verify the certificate against itself (self‑signed)
    const verified = cert.verify(cert);
    assert.strictEqual(verified, true, 'Self‑signed certificate should verify');
  });

  it('should reject verification when signature is tampered', function () {
    const cert = this.cert;

    cert.setSubject([makeAttr('CN', 'Leaf')]);
    cert.setIssuer([makeAttr('CN', 'Leaf')]); // self‑signed
    cert.publicKey = keyPair.publicKey;

    // Set validity
    setOneYearValidity(cert);

    cert.sign(keyPair.privateKey);

    // Corrupt the signature bytes
    const corruptedSignature = cert.signature.split('').map((c, i) => {
      // Flip a bit in the first byte
      return i === 0 ? String.fromCharCode(c.charCodeAt(0) ^ 0xFF) : c;
    }).join('');
    cert.signature = corruptedSignature;

    // Verification should now fail – handle possible exception thrown by verify()
    let verified;
    try {
      verified = cert.verify(cert);
    } catch (e) {
      verified = false;
    }
    assert.strictEqual(verified, false, 'Tampered signature should not verify');
  });

  it('should store unique IDs when provided', function () {
    const cert = this.cert;
    const uniqueId = String.fromCharCode(0x01, 0x02, 0x03);
    cert.setSubject([makeAttr('CN', 'Leaf')], uniqueId);
    cert.setIssuer([makeAttr('CN', 'Leaf')]); // self‑signed for consistency

    assert.strictEqual(cert.subject.uniqueId, uniqueId, 'Subject uniqueId should be stored');
    // issuer uniqueId is optional – ensure it is undefined when not set
    assert.strictEqual(cert.issuer.uniqueId, undefined);
  });

  it('should add extensions, retrieve them, sign, and verify the certificate', function () {
    const cert = this.cert;

    // Minimal subject/issuer so that signing works (self‑signed)
    cert.setSubject([makeAttr('CN', 'Leaf')]);
    cert.setIssuer([makeAttr('CN', 'Leaf')]);

    // Add a keyUsage extension (required for CA certificates)
    const keyUsageExt = {
      name: 'keyUsage',
      digitalSignature: true,
      keyEncipherment: true,
      critical: true
    };
    // Add a basicConstraints extension marking it as a CA
    const basicConstraintsExt = {
      name: 'basicConstraints',
      cA: true,
      critical: true
    };
    cert.setExtensions([keyUsageExt, basicConstraintsExt]);

    // Verify that extensions can be retrieved by name
    const retrievedKeyUsage = cert.getExtension('keyUsage');
    assert(retrievedKeyUsage, 'keyUsage extension should be retrievable');
    assert.strictEqual(retrievedKeyUsage.digitalSignature, true);
    const retrievedBC = cert.getExtension('basicConstraints');
    assert(retrievedBC && retrievedBC.cA, 'basicConstraints.cA should be true');

    // Set validity
    setOneYearValidity(cert);

    // Assign the public key that will be embedded in the certificate
    cert.publicKey = keyPair.publicKey;

    // Sign with the private key (using default SHA-1 digest)
    cert.sign(keyPair.privateKey);

    // After signing, signatureOid and signature should be present
    assert(cert.signatureOid, 'signatureOid should be set after signing');
    assert(cert.signature, 'signature should be set after signing');

    // Verify the certificate against itself (self‑signed)
    const verified = cert.verify(cert);
    assert.strictEqual(verified, true, 'Self‑signed certificate should verify');
  });

  it('should round‑trip through PEM encoding/decoding', function () {
    const cert = this.cert;

    cert.setSubject([makeAttr('CN', 'Leaf')]);
    cert.setIssuer([makeAttr('CN', 'Leaf')]);
    cert.publicKey = keyPair.publicKey;

    // Set validity
    setOneYearValidity(cert);

    cert.sign(keyPair.privateKey);

    // Convert to PEM
    const pem = node_forge.pki.certificateToPem(cert);
    assert(typeof pem === 'string' && pem.includes('BEGIN CERTIFICATE'), 'PEM output should be a string');

    // Parse back from PEM
    const parsed = node_forge.pki.certificateFromPem(pem);
    // The parsed certificate should retain the same public key OID and serial
    assert.strictEqual(parsed.serialNumber, cert.serialNumber, 'Serial numbers should match after PEM round‑trip');
    assert.strictEqual(parsed.signatureOid, cert.signatureOid, 'Signature OID should match after PEM round‑trip');
    // Verify the parsed certificate (self‑signed)
    assert.strictEqual(parsed.verify(parsed), true, 'Parsed self‑signed certificate should verify');
  });

  it('should verify a leaf certificate signed by a CA using a CA store', function () {
    // ---- Create a root (CA) certificate ----
    const rootKeyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const rootCert = node_forge.pki.createCertificate();
    rootCert.setSubject([makeAttr('CN', 'Root CA')]);
    rootCert.setIssuer([makeAttr('CN', 'Root CA')]); // self‑signed
    rootCert.publicKey = rootKeyPair.publicKey;
    rootCert.serialNumber = '01';
    rootCert.setExtensions([
      { name: 'basicConstraints', cA: true, critical: true },
      { name: 'keyUsage', keyCertSign: true, cRLSign: true, critical: true }
    ]);
    setOneYearValidity(rootCert);
    rootCert.sign(rootKeyPair.privateKey);

    // ---- Create a leaf certificate signed by the root CA ----
    const leafCert = node_forge.pki.createCertificate();
    leafCert.setSubject([makeAttr('CN', 'Leaf')]);
    leafCert.setIssuer([makeAttr('CN', 'Root CA')]); // issuer matches root
    leafCert.publicKey = keyPair.publicKey;
    leafCert.serialNumber = '02';
    leafCert.setExtensions([
      { name: 'basicConstraints', cA: false },
      { name: 'keyUsage', digitalSignature: true, keyEncipherment: true }
    ]);
    setOneYearValidity(leafCert);
    leafCert.sign(rootKeyPair.privateKey); // signed with root's private key

    // Create a CA store containing the root certificate (direct object, not PEM)
    const caStore = node_forge.pki.createCaStore([rootCert]);

    // Verify the leaf certificate against the CA store (chain: leaf -> root)
    const chain = [leafCert, rootCert];
    const result = node_forge.pki.verifyCertificateChain(caStore, chain);
    assert.strictEqual(result, true, 'Leaf certificate should verify against the CA store');
  });

  it('should fail verification when issuer does not match any trusted CA', function () {
    // ---- Trusted root CA ----
    const trustedRootKey = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const trustedRoot = node_forge.pki.createCertificate();
    trustedRoot.setSubject([makeAttr('CN', 'Trusted Root')]);
    trustedRoot.setIssuer([makeAttr('CN', 'Trusted Root')]);
    trustedRoot.publicKey = trustedRootKey.publicKey;
    trustedRoot.setExtensions([
      { name: 'basicConstraints', cA: true, critical: true },
      { name: 'keyUsage', keyCertSign: true, critical: true }
    ]);
    setOneYearValidity(trustedRoot);
    trustedRoot.sign(trustedRootKey.privateKey);
    const caStore = node_forge.pki.createCaStore([trustedRoot]);

    // ---- Untrusted leaf (signed by a different CA) ----
    const otherKey = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const otherRoot = node_forge.pki.createCertificate();
    otherRoot.setSubject([makeAttr('CN', 'Other Root')]);
    otherRoot.setIssuer([makeAttr('CN', 'Other Root')]);
    otherRoot.publicKey = otherKey.publicKey;
    otherRoot.setExtensions([
      { name: 'basicConstraints', cA: true, critical: true },
      { name: 'keyUsage', keyCertSign: true, critical: true }
    ]);
    setOneYearValidity(otherRoot);
    otherRoot.sign(otherKey.privateKey);

    const leaf = node_forge.pki.createCertificate();
    leaf.setSubject([makeAttr('CN', 'Leaf')]);
    leaf.setIssuer([makeAttr('CN', 'Other Root')]); // issuer is not trustedRoot
    leaf.publicKey = keyPair.publicKey;
    leaf.setExtensions([
      { name: 'basicConstraints', cA: false },
      { name: 'keyUsage', digitalSignature: true }
    ]);
    setOneYearValidity(leaf);
    leaf.sign(otherKey.privateKey);

    // Verify should throw an error indicating unknown CA
    const chain = [leaf, otherRoot];
    assert.throws(() => {
      node_forge.pki.verifyCertificateChain(caStore, chain);
    }, err => {
      // The error object contains an `error` property with the specific code
      return err && err.error === node_forge.pki.certificateError.unknown_ca;
    }, 'Verification should fail with unknown_ca error');
  });
});
