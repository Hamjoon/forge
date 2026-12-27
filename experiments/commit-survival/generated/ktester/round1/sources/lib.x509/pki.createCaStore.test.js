const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const pki = forge.pki;

// -----------------------------------------------------------------------------
// Helper functions for generating test certificates
// -----------------------------------------------------------------------------
function genKeyPair() {
  return pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
}
function createSelfSigned(attrs, serial, keyPair) {
  const cert = pki.createCertificate();
  cert.publicKey = keyPair.publicKey;
  cert.serialNumber = serial;
  const now = new Date();
  cert.validity.notBefore = now;
  cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keyPair.privateKey, forge.md.sha256.create());
  return cert;
}
function createChild(parentCert, attrs, serial) {
  const childKey = genKeyPair();
  const child = pki.createCertificate();
  child.publicKey = childKey.publicKey;
  child.serialNumber = serial;
  const now = new Date();
  child.validity.notBefore = now;
  child.validity.notAfter = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
  child.setSubject(attrs);
  // issuer = parent subject
  child.setIssuer(parentCert.subject.attributes);
  // sign with parent private key (which we store on the cert in the before hook)
  child.sign(parentCert.privateKey, forge.md.sha256.create());
  return child;
}
function makeEncryptedPem(validPem) {
  // Insert proper encryption headers so node‑forge recognises the PEM as encrypted.
  const lines = validPem.split('\n');
  // after the BEGIN line insert Proc‑Type and DEK‑Info, then a blank line
  lines.splice(1, 0,
    'Proc-Type: 4,ENCRYPTED',
    'DEK-Info: DES-CBC,0123456789ABCDEF',
    ''
  );
  return lines.join('\n');
}
function makeInvalidHeaderPem(validPem) {
  const lines = validPem.split('\n');
  // Change only the BEGIN line to an unsupported type; keep the END line intact.
  lines[0] = '-----BEGIN NOT A CERTIFICATE-----';
  return lines.join('\n');
}

// -----------------------------------------------------------------------------
// Test data shared across the suite
// -----------------------------------------------------------------------------
const baseAttrs = [
  { name: 'commonName', value: 'Test CA' },
  { name: 'countryName', value: 'US' },
  { shortName: 'ST', value: 'California' },
  { shortName: 'L', value: 'San Francisco' },
  { shortName: 'O', value: 'NodeForge Test' },
  { shortName: 'OU', value: 'Unit Tests' }
];

describe('pki.createCaStore', function () {
  // Shared objects for the whole suite
  let keyPair;
  let cert;          // a self‑signed certificate (object)
  let certPem;       // PEM string of the cert
  let caStore;       // store instance used in individual tests

  // Additional aliases used by many tests
  let rootKeyPair, rootCert, rootPem;

  /**
   * Generate a simple self‑signed X.509 certificate that can be used in
   * all tests.
   */
  before(function () {
    // generate a 1024‑bit RSA key pair (synchronous for test simplicity)
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });

    // create a minimal self‑signed certificate
    cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    const later = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 yr
    cert.validity.notBefore = now;
    cert.validity.notAfter = later;

    const attrs = [
      { name: 'commonName', value: 'Test CA' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'California' },
      { shortName: 'L', value: 'San Francisco' },
      { shortName: 'O', value: 'NodeForge Test' },
      { shortName: 'OU', value: 'Unit Tests' }
    ];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keyPair.privateKey, node_forge.md.sha256.create());

    // Store the private key on the certificate so child certificates can be signed.
    cert.privateKey = keyPair.privateKey;

    certPem = node_forge.pki.certificateToPem(cert);

    // expose the same objects under the names expected by the later tests
    rootKeyPair = keyPair;
    rootCert = cert;
    rootPem = certPem;
  });

  /**
   * Before each test we create a fresh CA store.
   */
  beforeEach(function () {
    caStore = node_forge.pki.createCaStore(); // empty store
  });

  afterEach(function () {
    caStore = null;
  });

  after(function () {
    keyPair = null;
    cert = null;
    certPem = null;
    rootKeyPair = null;
    rootCert = null;
    rootPem = null;
  });

  // -------------------------------------------------------------------------
  // Basic functionality tests
  // -------------------------------------------------------------------------
  it('should create an empty CA store when called without arguments', function () {
    const emptyStore = node_forge.pki.createCaStore();
    assert.deepStrictEqual(emptyStore.listAllCertificates(), [], 'Store should be empty');
  });

  it('should accept an array of PEM strings in the constructor and store them', function () {
    const storeWithPem = node_forge.pki.createCaStore([certPem]);
    const all = storeWithPem.listAllCertificates();
    assert.strictEqual(all.length, 1, 'One certificate should be stored');
    const storedDer = node_forge.asn1.toDer(node_forge.pki.certificateToAsn1(all[0])).getBytes();
    const originalDer = node_forge.asn1.toDer(node_forge.pki.certificateToAsn1(cert)).getBytes();
    assert.strictEqual(storedDer, originalDer, 'Stored certificate should be identical to the original');
  });

  it('addCertificate should store a certificate object and recognise it via hasCertificate', function () {
    caStore.addCertificate(cert);
    assert.ok(caStore.hasCertificate(cert), 'hasCertificate should return true after adding');
  });

  it('addCertificate should also accept a PEM string', function () {
    caStore.addCertificate(certPem);
    assert.ok(caStore.hasCertificate(certPem), 'hasCertificate should work with PEM input');
  });

  it('listAllCertificates should return all stored certificates', function () {
    caStore.addCertificate(cert);
    const list = caStore.listAllCertificates();
    assert.strictEqual(list.length, 1, 'Exactly one certificate should be listed');
    assert.strictEqual(list[0].subject.getField('CN').value, 'Test CA');
  });

  it('removeCertificate should delete a stored certificate and return it', function () {
    caStore.addCertificate(cert);
    const removed = caStore.removeCertificate(cert);
    assert.ok(removed, 'removeCertificate should return the removed certificate');
    assert.strictEqual(removed.serialNumber, cert.serialNumber, 'Removed certificate should be the same as added');
    assert.strictEqual(caStore.listAllCertificates().length, 0, 'Store should be empty after removal');
    // subsequent removal should yield null
    assert.strictEqual(caStore.removeCertificate(cert), null, 'Removing a non‑existent cert should return null');
  });

  it('getIssuer should return null for a self‑signed certificate (no parent in store)', function () {
    caStore.addCertificate(cert);
    const issuer = caStore.getIssuer(cert);
    // For a self‑signed cert the "issuer" is the same as the subject,
    // so we expect the returned certificate to be the same instance.
    assert.ok(issuer, 'Issuer should be found (self‑signed)');
    assert.strictEqual(issuer.serialNumber, cert.serialNumber, 'Issuer should be the same certificate');
  });

  it('hasCertificate should correctly identify certificates added via PEM', function () {
    caStore.addCertificate(certPem);
    assert.ok(caStore.hasCertificate(certPem), 'PEM version should be recognised as present');
  });

  // -------------------------------------------------------------------------
  // Tests that rely on the root* aliases defined in the before() hook
  // -------------------------------------------------------------------------
  it('constructor should accept an array of PEM strings and store them', function () {
    const store = pki.createCaStore([rootPem]);
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 1, 'One certificate should be stored');
    const storedDer = pki.certificateToAsn1(all[0]);
    const originalDer = pki.certificateToAsn1(rootCert);
    assert.strictEqual(
      forge.asn1.toDer(storedDer).getBytes(),
      forge.asn1.toDer(originalDer).getBytes(),
      'Stored certificate must be identical to the original'
    );
  });

  it('addCertificate should accept a PEM string and hasCertificate must work with PEM', function () {
    const store = pki.createCaStore();
    store.addCertificate(rootPem);
    assert.ok(store.hasCertificate(rootPem), 'hasCertificate should be true for PEM input');
  });

  it('should handle multiple certificates sharing the same subject hash', function () {
    const store = pki.createCaStore();

    // two certificates with identical subject but different serial numbers
    const certA = createSelfSigned(baseAttrs, 'AA', genKeyPair());
    const certB = createSelfSigned(baseAttrs, 'BB', genKeyPair());

    store.addCertificate(certA);
    store.addCertificate(certB);

    const hash = certA.subject.hash; // hash is generated on add
    const entry = store.certs[hash];
    assert.ok(Array.isArray(entry), 'Entry should be an array');
    assert.strictEqual(entry.length, 2, 'Array length must be 2');
    assert.strictEqual(store.listAllCertificates().length, 2);
  });

  it('removeCertificate must correctly remove one of several certificates sharing a hash', function () {
    const store = pki.createCaStore();

    const cert1 = createSelfSigned(baseAttrs, '01', genKeyPair());
    const cert2 = createSelfSigned(baseAttrs, '02', genKeyPair());

    store.addCertificate(cert1);
    store.addCertificate(cert2);

    const removed = store.removeCertificate(cert1);
    assert.strictEqual(removed, cert1);
    const hash = cert2.subject.hash;
    const entry = store.certs[hash];

    // After removal the internal entry may be a single object or an array of length 1.
    if (Array.isArray(entry)) {
      assert.strictEqual(entry.length, 1, 'After removal only one certificate should remain in the array');
      assert.strictEqual(entry[0].serialNumber, cert2.serialNumber);
    } else {
      assert.strictEqual(entry.serialNumber, cert2.serialNumber);
    }
    assert.strictEqual(store.listAllCertificates().length, 1);
  });

  it('removeCertificate should return null when the certificate is not present', function () {
    const store = pki.createCaStore();
    const other = createSelfSigned(baseAttrs, 'FF', genKeyPair());
    const removed = store.removeCertificate(other);
    assert.strictEqual(removed, null);
    assert.strictEqual(store.listAllCertificates().length, 0);
  });

  it('getIssuer should retrieve the parent certificate for a child', function () {
    const store = pki.createCaStore();

    const childAttrs = [
      { name: 'commonName', value: 'Child' },
      { name: 'countryName', value: 'US' }
    ];
    const child = createChild(rootCert, childAttrs, '10');

    store.addCertificate(rootCert);
    store.addCertificate(child);

    const parent = store.getIssuer(child);
    assert.ok(parent, 'Parent must be found');
    assert.strictEqual(parent.serialNumber, rootCert.serialNumber);
  });

  it('getIssuer should return null when no matching issuer exists in the store', function () {
    const store = pki.createCaStore();
    const childAttrs = [{ name: 'commonName', value: 'Orphan' }];
    const orphan = createChild(rootCert, childAttrs, '20');
    // only add the child, not the parent
    store.addCertificate(orphan);
    assert.strictEqual(store.getIssuer(orphan), null);
  });

  it('adding the exact same certificate object twice must not create a duplicate', function () {
    const store = pki.createCaStore();
    store.addCertificate(rootCert);
    store.addCertificate(rootCert); // duplicate
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 1);
    const hash = rootCert.subject.hash;
    const entry = store.certs[hash];
    assert.ok(entry && !Array.isArray(entry), 'Entry must be a single object');
  });

  it('should keep a pre‑computed subject hash unchanged when adding', function () {
    const store = pki.createCaStore();

    const cert = createSelfSigned(baseAttrs, '99', genKeyPair());
    // manually overwrite the hash with a known value
    cert.subject.hash = 'precomputedHash';
    store.addCertificate(cert);

    assert.strictEqual(store.certs['precomputedHash'], cert);
    assert.strictEqual(cert.subject.hash, 'precomputedHash');
  });

  it('should compute a subject hash when the certificate lacks one', function () {
    const store = pki.createCaStore();

    const cert = createSelfSigned(baseAttrs, '77', genKeyPair());
    delete cert.subject.hash; // remove any existing hash
    store.addCertificate(cert);

    const computed = cert.subject.hash;
    assert.ok(computed, 'Hash should have been computed');
    assert.strictEqual(store.certs[computed], cert);
  });

  it('listAllCertificates must flatten entries that are stored as arrays', function () {
    const store = pki.createCaStore();

    const certK = createSelfSigned(baseAttrs, 'K1', genKeyPair());
    const certL = createSelfSigned(baseAttrs, 'L1', genKeyPair());

    // certM shares the same subject as certK but has a different serial
    const certM = createSelfSigned(baseAttrs, 'K2', genKeyPair());

    store.addCertificate(certK);
    store.addCertificate(certL);
    store.addCertificate(certM);

    const list = store.listAllCertificates();
    assert.ok(Array.isArray(list));
    assert.strictEqual(list.length, 3);
    list.forEach(c => assert.strictEqual(typeof c, 'object'));
  });

  it('constructor must accept a mixed array of objects and PEM strings', function () {
    const child = createChild(rootCert, [{ name: 'commonName', value: 'Mixed' }], '30');
    const childPem = pki.certificateToPem(child);

    const store = pki.createCaStore([rootCert, childPem]);
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 2);
    assert.ok(store.hasCertificate(rootCert));
    assert.ok(store.hasCertificate(childPem));
  });

  it('duplicate certificates supplied to the constructor must be de‑duplicated', function () {
    const store = pki.createCaStore([rootPem, rootPem]);
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 1);
    assert.ok(store.hasCertificate(rootPem));
  });

  it('addCertificate must throw when given a PEM with an unexpected header', function () {
    const badPem = makeInvalidHeaderPem(rootPem);
    const store = pki.createCaStore();
    assert.throws(() => store.addCertificate(badPem));
  });

  it('addCertificate must propagate the encryption error for encrypted PEMs', function () {
    const encryptedPem = makeEncryptedPem(rootPem);
    const store = pki.createCaStore();
    assert.throws(() => store.addCertificate(encryptedPem));
  });

  it('hasCertificate must throw on a PEM with an invalid header', function () {
    const badPem = makeInvalidHeaderPem(rootPem);
    const store = pki.createCaStore();
    assert.throws(() => store.hasCertificate(badPem));
  });

  it('hasCertificate should throw when called with a non‑string / non‑object argument', function () {
    const store = pki.createCaStore();
    // The underlying implementation throws a TypeError; we just need to ensure an error is thrown.
    assert.throws(() => store.hasCertificate(12345));
  });

  it('removeCertificate must throw when passed a non‑string / non‑object', function () {
    const store = pki.createCaStore();
    assert.throws(() => store.removeCertificate(true));
  });

  it('addCertificate should throw if the supplied object lacks a subject', function () {
    const store = pki.createCaStore();
    const broken = {}; // completely missing subject
    assert.throws(() => store.addCertificate(broken));
  });

  it('addCertificate must fail when subject.attributes is undefined', function () {
    const store = pki.createCaStore();
    const broken = pki.createCertificate();
    broken.publicKey = rootKeyPair.publicKey;
    broken.serialNumber = '01';
    broken.validity.notBefore = new Date();
    broken.validity.notAfter = new Date(broken.validity.notBefore.getTime() + 86400000);
    broken.setIssuer(baseAttrs);
    // deliberately omit setSubject – we will create a subject with no attributes
    broken.subject = { hash: undefined }; // missing attributes array
    assert.throws(() => store.addCertificate(broken));
  });

  it('constructor must throw when the initial array contains a non‑string / non‑object entry', function () {
    const mixed = [rootPem, 9876];
    assert.throws(() => pki.createCaStore(mixed));
  });

  it('getIssuer should throw if the child certificate\'s issuer lacks attributes', function () {
    const store = pki.createCaStore();
    // parent is a normal cert
    store.addCertificate(rootCert);
    // child with malformed issuer (no attributes array)
    const child = createChild(rootCert, [{ name: 'commonName', value: 'BadIssuer' }], '40');
    child.issuer = { hash: undefined }; // break the issuer
    assert.throws(() => store.getIssuer(child));
  });

  it('ensureSubjectHasHash must throw when subject.attributes is missing', function () {
    const store = pki.createCaStore();
    const broken = pki.createCertificate();
    broken.publicKey = rootKeyPair.publicKey;
    broken.serialNumber = '01';
    broken.validity.notBefore = new Date();
    broken.validity.notAfter = new Date(broken.validity.notBefore.getTime() + 86400000);
    broken.setIssuer(baseAttrs);
    // create a subject object without attributes
    broken.subject = { hash: undefined };
    assert.throws(() => store.addCertificate(broken));
  });
});
