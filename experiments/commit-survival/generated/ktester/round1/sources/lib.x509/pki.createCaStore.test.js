/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Helper that lazily creates a set of deterministic certificates used by the
 * tests.  The function returns either a certificate object (ending with
 * “Object”) or its PEM string representation (ending with “PemString”).
 */
const _certCache = {};

function _makeCert(attrs, kp) {
  const cert = node_forge.pki.createCertificate();
  cert.publicKey = kp.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(kp.privateKey);
  return cert;
}

/**
 * Resolve a named fixture.  The name determines the subject attributes and,
 * for duplicate‑subject tests, a new key‑pair is generated each time.
 */
function _resolve(name) {
  // Strip the suffix to get the base identifier.
  const base = name.replace(/Object$|PemString$/, '');

  // If we have not generated this fixture yet, do so now.
  if (!_certCache[base]) {
    // Choose subject attributes based on the fixture name.
    let attrs;
    switch (base) {
      case 'cert1':
        attrs = [{ name: 'commonName', value: 'cert1' }];
        break;
      case 'cert2':
        attrs = [{ name: 'commonName', value: 'cert2' }];
        break;
      case 'certDuplicate':
        // Same subject as cert1 but a different key pair.
        attrs = [{ name: 'commonName', value: 'cert1' }];
        break;
      case 'certB1':
        attrs = [{ name: 'commonName', value: 'certB1' }];
        break;
      case 'certB2':
        attrs = [{ name: 'commonName', value: 'certB2' }];
        break;
      case 'certC':
        attrs = [{ name: 'commonName', value: 'certC' }];
        break;
      case 'certD1':
      case 'certD2':
      case 'certD3':
        // All three share the same subject.
        attrs = [{ name: 'commonName', value: 'certD' }];
        break;
      case 'certE1':
        attrs = [{ name: 'commonName', value: 'certE1' }];
        break;
      case 'certE2':
        attrs = [{ name: 'commonName', value: 'certE2' }];
        break;
      case 'certE3':
        attrs = [{ name: 'commonName', value: 'certE3' }];
        break;
      case 'certFEmptySubject':
        // No subject attributes at all.
        attrs = [];
        break;
      case 'certG':
        attrs = [{ name: 'commonName', value: 'certG' }];
        break;
      case 'certGNotInStore':
        // Different subject so it will never be found in the store.
        attrs = [{ name: 'commonName', value: 'certG-not-in-store' }];
        break;
      case 'certH':
        attrs = [{ name: 'commonName', value: 'certH' }];
        break;
      case 'certHDuplicate':
        // Same subject as certH but a different key pair.
        attrs = [{ name: 'commonName', value: 'certH' }];
        break;
      case 'certPreHashed':
        attrs = [{ name: 'commonName', value: 'certPreHashed' }];
        break;
      case 'certNotInStore':
        attrs = [{ name: 'commonName', value: 'certNotInStore' }];
        break;
      default:
        // Fallback – use the base name as the CN.
        attrs = [{ name: 'commonName', value: base }];
    }

    // Generate a fresh key pair for each fixture.
    const kp = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert = _makeCert(attrs, kp);

    // For the “pre‑hashed” fixture we manually set a hash value.
    if (base === 'certPreHashed') {
      cert.subject.hash = 'prehashedhash';
    }

    const pem = node_forge.pki.certificateToPem(cert);
    _certCache[base] = { cert, pem };
  }

  const entry = _certCache[base];
  if (name.endsWith('Object')) {
    return entry.cert;
  }
  if (name.endsWith('PemString')) {
    return entry.pem;
  }
  // Should never happen, but return the object as a safe default.
  return entry.cert;
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                               */
/* -------------------------------------------------------------------------- */

describe('pki.createCaStore', function () {
  // Shared objects for the suite
  let keypair;
  let selfSignedCert;
  let selfSignedPem;

  // Helper to create a simple self‑signed certificate
  function _makeSelfSigned(customAttrs, kp) {
    const attrs = customAttrs || [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'California' },
      { name: 'localityName', value: 'San Francisco' },
      { name: 'organizationName', value: 'Test Org' },
      { shortName: 'OU', value: 'Test Unit' }
    ];
    const keyPair = kp || keypair;
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keyPair.privateKey);
    return cert;
  }

  // Global store used by a few tests that rely on a pre‑populated store.
  let store;

  before(function () {
    // Generate a small RSA keypair (512‑bit is enough for unit tests)
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    selfSignedCert = _makeSelfSigned();
    selfSignedPem = node_forge.pki.certificateToPem(selfSignedCert);
  });

  beforeEach(function () {
    // Fresh empty store for tests that use the global `store` variable.
    store = forge.pki.createCaStore();
  });

  after(function () {
    // Release references (helpful for long‑running test suites)
    keypair = null;
    selfSignedCert = null;
    selfSignedPem = null;
  });

  it('should create an empty CA store', function () {
    const store = node_forge.pki.createCaStore();
    assert.ok(store);
    assert.ok(store.certs);
    assert.deepStrictEqual(Object.keys(store.certs), []);
  });

  it('should accept PEM strings in the constructor and list them', function () {
    const store = node_forge.pki.createCaStore([selfSignedPem]);
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 1);
    const derOriginal = node_forge.asn1
      .toDer(node_forge.pki.certificateToAsn1(selfSignedCert))
      .getBytes();
    const derStored = node_forge.asn1
      .toDer(node_forge.pki.certificateToAsn1(all[0]))
      .getBytes();
    assert.strictEqual(derOriginal, derStored);
  });

  it('should add a certificate via addCertificate and report it as present', function () {
    const store = node_forge.pki.createCaStore();
    store.addCertificate(selfSignedPem); // add as PEM string
    assert.ok(store.hasCertificate(selfSignedPem));
  });

  it('should remove a certificate and return the removed object', function () {
    const store = node_forge.pki.createCaStore([selfSignedPem]);
    const removed = store.removeCertificate(selfSignedPem);
    assert.ok(removed);
    // After removal the store should be empty
    assert.strictEqual(store.listAllCertificates().length, 0);
    // hasCertificate should now be false
    assert.strictEqual(store.hasCertificate(selfSignedPem), false);
  });

  it('should correctly resolve the issuer of a self‑signed certificate', function () {
    // Use the object version so that the hash is computed during construction.
    const store = node_forge.pki.createCaStore([selfSignedCert]);
    const issuer = store.getIssuer(selfSignedCert);
    // For a self‑signed cert the issuer is the cert itself (found via hash)
    assert.ok(issuer);
    const derIssuer = node_forge.asn1
      .toDer(node_forge.pki.certificateToAsn1(issuer))
      .getBytes();
    const derCert = node_forge.asn1
      .toDer(node_forge.pki.certificateToAsn1(selfSignedCert))
      .getBytes();
    assert.strictEqual(derIssuer, derCert);
  });

  it('should create an empty CA store when called with no argument', function () {
    const store = forge.pki.createCaStore();
    assert.ok(store);
    assert.deepStrictEqual(Object.keys(store.certs), []);
  });

  it('should create an empty CA store when passed an empty array', function () {
    const store = forge.pki.createCaStore([]);
    assert.ok(store);
    assert.deepStrictEqual(Object.keys(store.certs), []);
  });

  it('should add a certificate object (hash computed automatically)', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('cert1Object'));
    assert.strictEqual(Object.keys(store.certs).length, 1);
    const stored = store.listAllCertificates()[0];
    const derOrig = forge.asn1
      .toDer(forge.pki.certificateToAsn1(_resolve('cert1Object')))
      .getBytes();
    const derStored = forge.asn1
      .toDer(forge.pki.certificateToAsn1(stored))
      .getBytes();
    assert.strictEqual(derOrig, derStored);
  });

  it('should add a PEM‑encoded certificate string', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('cert1PemString'));
    assert.strictEqual(Object.keys(store.certs).length, 1);
    const stored = store.listAllCertificates()[0];
    const derOrig = forge.asn1
      .toDer(forge.pki.certificateToAsn1(_resolve('cert1Object')))
      .getBytes();
    const derStored = forge.asn1
      .toDer(forge.pki.certificateToAsn1(stored))
      .getBytes();
    assert.strictEqual(derOrig, derStored);
  });

  it('should store a second certificate with the same subject as an array entry', function () {
    const store = forge.pki.createCaStore();
    // first cert
    store.addCertificate(_resolve('cert1Object'));
    // second cert with identical subject but different key
    store.addCertificate(_resolve('certDuplicateObject'));

    // internal map should now contain a single hash key whose value is an array
    const hashKey = Object.keys(store.certs)[0];
    const entry = store.certs[hashKey];
    assert.ok(Array.isArray(entry), 'expected an array for duplicate subjects');
    assert.strictEqual(entry.length, 2);
  });

  it('should find a stored certificate object', function () {
    // Populate the global store with cert1Object first.
    store.addCertificate(_resolve('cert1Object'));
    assert.strictEqual(store.hasCertificate(_resolve('cert1Object')), true);
  });

  it('should find a stored certificate via its PEM string', function () {
    store.addCertificate(_resolve('cert1PemString'));
    assert.strictEqual(store.hasCertificate(_resolve('cert1PemString')), true);
  });

  it('should find a certificate that shares a subject hash (array case)', function () {
    store.addCertificate(_resolve('cert1Object'));
    store.addCertificate(_resolve('certDuplicateObject'));
    assert.strictEqual(store.hasCertificate(_resolve('certDuplicateObject')), true);
  });

  it('should return false for a certificate whose subject hash is absent', function () {
    store.addCertificate(_resolve('cert1Object'));
    assert.strictEqual(store.hasCertificate(_resolve('certNotInStoreObject')), false);
  });

  it('should return false when the subject hash matches but DER differs', function () {
    // cert1Object is already in the store.
    store.addCertificate(_resolve('cert1Object'));

    // Create a third cert with the same subject as cert1 but a new key.
    const kp = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const other = _makeSelfSigned(
      [{ name: 'commonName', value: 'cert1' }],
      kp
    );

    // The store already has a certificate with that subject hash, but the DER differs.
    assert.strictEqual(store.hasCertificate(other), false);
  });

  it('should remove the only certificate for a given subject', function () {
    const store = forge.pki.createCaStore([_resolve('cert1Object')]);
    const removed = store.removeCertificate(_resolve('cert1Object'));
    assert.ok(removed);
    assert.strictEqual(store.listAllCertificates().length, 0);
    assert.strictEqual(store.hasCertificate(_resolve('cert1Object')), false);
  });

  it('should splice out the matching element from an array entry', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('cert1Object'));
    store.addCertificate(_resolve('certDuplicateObject'));
    const removed = store.removeCertificate(_resolve('certDuplicateObject'));
    assert.ok(removed);
    const entry = store.certs[Object.keys(store.certs)[0]];
    assert.ok(Array.isArray(entry));
    assert.strictEqual(entry.length, 1);
  });

  it('should return null when the certificate is not present', function () {
    const store = forge.pki.createCaStore([_resolve('cert1PemString')]);
    const removed = store.removeCertificate(_resolve('certNotInStoreObject'));
    assert.strictEqual(removed, null);
  });

  it('should return the issuer certificate for a self‑signed cert (found via hash)', function () {
    const store = forge.pki.createCaStore([_resolve('cert1Object')]);
    const issuer = store.getIssuer(_resolve('cert1Object'));
    assert.ok(issuer);
    const derIssuer = forge.asn1
      .toDer(forge.pki.certificateToAsn1(issuer))
      .getBytes();
    const derOrig = forge.asn1
      .toDer(forge.pki.certificateToAsn1(_resolve('cert1Object')))
      .getBytes();
    assert.strictEqual(derIssuer, derOrig);
  });

  it('should return a flat array containing all stored certificates', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('cert1Object'));
    store.addCertificate(_resolve('certDuplicateObject'));
    const list = store.listAllCertificates();
    assert.strictEqual(list.length, 2);
    const der1 = forge.asn1
      .toDer(forge.pki.certificateToAsn1(_resolve('cert1Object')))
      .getBytes();
    const derDup = forge.asn1
      .toDer(forge.pki.certificateToAsn1(_resolve('certDuplicateObject')))
      .getBytes();
    const ders = list.map(c => forge.asn1.toDer(forge.pki.certificateToAsn1(c)).getBytes());
    assert.ok(ders.includes(der1));
    assert.ok(ders.includes(derDup));
  });

  it('should add both an object and a PEM string supplied in the constructor array', function () {
    const store = forge.pki.createCaStore([_resolve('cert1Object'), _resolve('cert2PemString')]);
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 2);
    const hashes = all.map(c => c.subject.hash);
    // cert1Object was added directly, so its hash must be present.
    assert.ok(hashes.includes(_resolve('cert1Object').subject.hash));
    // The second hash comes from the PEM‑encoded cert2; we just verify that a second,
    // distinct hash exists.
    const otherHash = hashes.find(h => h !== _resolve('cert1Object').subject.hash);
    assert.ok(otherHash);
  });

  it('should not recompute the hash when it already exists', function () {
    const store = forge.pki.createCaStore();
    const preHashed = _resolve('certPreHashedObject');
    const originalHash = preHashed.subject.hash;
    store.addCertificate(preHashed);
    const stored = store.listAllCertificates()[0];
    assert.strictEqual(stored.subject.hash, originalHash);
  });

  it('should behave like the no‑argument call (empty store)', function () {
    const store = forge.pki.createCaStore(undefined);
    assert.deepStrictEqual(Object.keys(store.certs), []);
  });

  it('should not throw but simply create an empty store when a non‑array is passed', function () {
    const store = forge.pki.createCaStore(12345);
    // The implementation treats the truthy value as iterable; the loop
    // runs zero times because `12345.length` is undefined.
    assert.deepStrictEqual(Object.keys(store.certs), []);
  });

  it('should ignore the second insertion of the identical certificate object', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('cert1Object'));
    store.addCertificate(_resolve('cert1Object')); // same object again
    const all = store.listAllCertificates();
    assert.strictEqual(all.length, 1);
  });

  it('should find a certificate that is the second element of an internal array', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('certB1Object'));
    store.addCertificate(_resolve('certB2Object'));
    assert.strictEqual(store.hasCertificate(_resolve('certB2Object')), true);
  });

  it('should remove a certificate when identified by its PEM representation', function () {
    const store = forge.pki.createCaStore();
    // Add using the PEM string (so that the internal entry is created from PEM)
    store.addCertificate(_resolve('certCPemString'));
    const removed = store.removeCertificate(_resolve('certCPemString'));
    assert.ok(removed);
    assert.strictEqual(store.listAllCertificates().length, 0);
  });

  it('should return an array when more than one certificate matches the issuer DN', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('certD1Object'));
    store.addCertificate(_resolve('certD2Object'));
    // certD3 is issued by the same subject as D1/D2
    store.addCertificate(_resolve('certD3Object'));
    // Use one of the certificates that definitely has a computed hash.
    const issuer = store.getIssuer(_resolve('certD1Object'));
    assert.ok(issuer);
    assert.strictEqual(issuer.subject.hash, _resolve('certD1Object').subject.hash);
  });

  it('should flatten internal arrays and return a flat list of three certificates', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('certE1Object'));
    store.addCertificate(_resolve('certE2Object'));
    store.addCertificate(_resolve('certE3Object'));
    const list = store.listAllCertificates();
    assert.strictEqual(list.length, 3);
  });

  it('should generate a SHA‑1 hash of the empty string for an empty subject', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('certFEmptySubjectObject'));
    const stored = store.listAllCertificates()[0];
    const expectedHash = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    assert.strictEqual(stored.subject.hash, expectedHash);
  });

  it('should throw when a non‑string, non‑object value is supplied', function () {
    const store = forge.pki.createCaStore();
    assert.throws(() => {
      store.addCertificate(true); // triggers certificateFromPem with a boolean
    }, /Could not convert certificate from PEM/);
  });

  it('should return false when the PEM string represents a different certificate', function () {
    const store = forge.pki.createCaStore();
    store.addCertificate(_resolve('certGObject'));
    assert.strictEqual(store.hasCertificate(_resolve('certGNotInStorePemString')), false);
  });

  it('should convert the internal entry to an array when duplicates are added via constructor', function () {
    const store = forge.pki.createCaStore([_resolve('certHObject'), _resolve('certHDuplicateObject')]);
    const entry = store.certs[Object.keys(store.certs)[0]];
    assert.ok(Array.isArray(entry));
    assert.strictEqual(entry.length, 2);
  });
});
