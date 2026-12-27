const assert = require('assert');
const forge = require('node-forge');
const pki = forge.pki;

// Helper to create a simple X.509 certificate
function createCertificate(opts) {
  const keys = pki.rsa.generateKeyPair(512);
  const cert = pki.createCertificate();

  cert.publicKey = keys.publicKey;
  cert.serialNumber = (Math.floor(Math.random() * 100000)).toString(16);
  cert.validity.notBefore = opts.notBefore || new Date();
  cert.validity.notAfter =
    opts.notAfter ||
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year

  cert.setSubject(opts.subjectAttrs);
  cert.setIssuer(opts.issuerAttrs);
  cert.setExtensions(opts.extensions || []);

  // sign with the issuer's private key (or self‑sign if omitted)
  const issuerKey = opts.issuerKey || keys.privateKey;
  cert.sign(issuerKey, forge.md.sha256.create());

  // expose the key pair for later use (e.g., signing children)
  cert._keyPair = keys;
  return cert;
}

// Helper to create a critical, unsupported extension
function createUnsupportedCriticalExtension() {
  return {
    id: '1.2.3.4.5.6.7.8.9', // unknown OID
    critical: true,
    value: forge.util.createBuffer('unsupported').getBytes()
  };
}
function cnAttr(cn) {
  return [{ name: 'commonName', value: cn }];
}
function cloneCert(cert) {
  // shallow copy – sufficient for mutating the signature in tests
  const copy = Object.assign({}, cert);
  copy.publicKey = cert.publicKey;
  copy._keyPair = cert._keyPair;
  return copy;
}

describe('pki.verifyCertificateChain', function () {
  // Objects that live for the whole suite
  let rootCert, intermediateCert, leafCert;
  let caStore;

  before(function () {
    // ---- Root CA -------------------------------------------------
    const rootAttrs = [{ name: 'commonName', value: 'Root CA' }];
    rootCert = createCertificate({
      subjectAttrs: rootAttrs,
      issuerAttrs: rootAttrs,
      extensions: [{ name: 'basicConstraints', cA: true }]
    });

    // ---- Intermediate CA -----------------------------------------
    const interAttrs = [{ name: 'commonName', value: 'Intermediate CA' }];
    intermediateCert = createCertificate({
      subjectAttrs: interAttrs,
      issuerAttrs: rootCert.subject.attributes,
      issuerKey: rootCert._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: true, pathLenConstraint: 0 },
        { name: 'keyUsage', keyCertSign: true, cRLSign: true }
      ]
    });

    // ---- End‑entity (leaf) certificate ---------------------------
    const leafAttrs = [{ name: 'commonName', value: 'www.example.com' }];
    leafCert = createCertificate({
      subjectAttrs: leafAttrs,
      issuerAttrs: intermediateCert.subject.attributes,
      issuerKey: intermediateCert._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true, keyEncipherment: true }
      ]
    });

    // ---- CA store ------------------------------------------------
    caStore = pki.createCaStore([rootCert]);
  });

  it('should verify a valid certificate chain', function () {
    const chain = [leafCert, intermediateCert];
    const result = pki.verifyCertificateChain(caStore, chain);
    assert.strictEqual(result, true);
  });

  it('should reject a chain whose root is not trusted (unknown_ca)', function () {
    const untrustedStore = pki.createCaStore(); // empty store
    const chain = [leafCert, intermediateCert];
    assert.throws(() => {
      pki.verifyCertificateChain(untrustedStore, chain);
    }, err => err && err.error === pki.certificateError.unknown_ca);
  });

  it('should reject an expired leaf certificate (certificate_expired)', function () {
    const expiredLeaf = createCertificate({
      subjectAttrs: [{ name: 'commonName', value: 'expired.example.com' }],
      issuerAttrs: intermediateCert.subject.attributes,
      issuerKey: intermediateCert._keyPair.privateKey,
      notBefore: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
      notAfter: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // yesterday
    });

    const chain = [expiredLeaf, intermediateCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err && err.error === pki.certificateError.certificate_expired);
  });

  it('should reject a certificate with an unsupported critical extension', function () {
    const badLeaf = createCertificate({
      subjectAttrs: [{ name: 'commonName', value: 'bad.example.com' }],
      issuerAttrs: intermediateCert.subject.attributes,
      issuerKey: intermediateCert._keyPair.privateKey,
      extensions: [createUnsupportedCriticalExtension()]
    });

    const chain = [badLeaf, intermediateCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err && err.error === pki.certificateError.unsupported_certificate);
  });

  it('should reject a leaf whose signature is tampered (bad_certificate)', function () {
    // Clone leaf and corrupt its signature bytes
    const tamperedLeaf = cloneCert(leafCert);
    // flip a byte in the signature
    const sigBytes = tamperedLeaf.signature;
    const corrupted =
      String.fromCharCode(sigBytes.charCodeAt(0) ^ 0xff) + sigBytes.slice(1);
    tamperedLeaf.signature = corrupted;

    const chain = [tamperedLeaf, intermediateCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err && err.error === pki.certificateError.bad_certificate);
  });

  it('should reject an intermediate CA missing keyUsage.keyCertSign (bad_certificate)', function () {
    // Intermediate without keyUsage extension
    const interNoKeyUsage = createCertificate({
      subjectAttrs: cnAttr('Intermediate NoKeyUsage'),
      issuerAttrs: rootCert.subject.attributes,
      issuerKey: rootCert._keyPair.privateKey,
      extensions: [{ name: 'basicConstraints', cA: true }]
    });

    const leaf = createCertificate({
      subjectAttrs: cnAttr('leaf.noKeyUsage'),
      issuerAttrs: interNoKeyUsage.subject.attributes,
      issuerKey: interNoKeyUsage._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true }
      ]
    });

    const chain = [leaf, interNoKeyUsage];
    assert.throws(() => pki.verifyCertificateChain(caStore, chain));
  });

  it('should reject an intermediate CA missing basicConstraints (bad_certificate)', function () {
    // Intermediate with keyUsage.keyCertSign but no basicConstraints
    const interNoBC = createCertificate({
      subjectAttrs: cnAttr('Intermediate NoBC'),
      issuerAttrs: rootCert.subject.attributes,
      issuerKey: rootCert._keyPair.privateKey,
      extensions: [{ name: 'keyUsage', keyCertSign: true }]
    });

    const leaf = createCertificate({
      subjectAttrs: cnAttr('leaf.noBC'),
      issuerAttrs: interNoBC.subject.attributes,
      issuerKey: interNoBC._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true }
      ]
    });

    const chain = [leaf, interNoBC];
    assert.throws(() => pki.verifyCertificateChain(caStore, chain));
  });

  it('should reject a chain that violates pathLenConstraint (bad_certificate)', function () {
    // Intermediate1 with pathLenConstraint = 0 (no further CAs allowed)
    const inter1 = createCertificate({
      subjectAttrs: cnAttr('Intermediate 1'),
      issuerAttrs: rootCert.subject.attributes,
      issuerKey: rootCert._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: true, pathLenConstraint: 0 },
        { name: 'keyUsage', keyCertSign: true }
      ]
    });

    // Intermediate2 (another CA) signed by Intermediate1 – this should break the constraint
    const inter2 = createCertificate({
      subjectAttrs: cnAttr('Intermediate 2'),
      issuerAttrs: inter1.subject.attributes,
      issuerKey: inter1._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: true },
        { name: 'keyUsage', keyCertSign: true }
      ]
    });

    const leaf = createCertificate({
      subjectAttrs: cnAttr('leaf.pathlen'),
      issuerAttrs: inter2.subject.attributes,
      issuerKey: inter2._keyPair.privateKey,
      extensions: [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true }
      ]
    });

    const chain = [leaf, inter2, inter1];
    assert.throws(() => pki.verifyCertificateChain(caStore, chain));
  });

  it('should propagate a custom verify rejection (custom error)', function () {
    const chain = [leafCert, intermediateCert];
    const options = {
      verify: function (verified, depth, certs) {
        // reject only the leaf (depth === 0)
        return depth === 0
          ? { error: 'custom_reject', message: 'Leaf not accepted' }
          : true;
      }
    };
    assert.throws(
      () => pki.verifyCertificateChain(caStore, chain, options),
      err => err && err.error === 'custom_reject' && err.message === 'Leaf not accepted'
    );
  });

  it('should verify when validityCheckDate is null (skip date check)', function () {
    const futureLeaf = createCertificate({
      subjectAttrs: cnAttr('future.example.com'),
      issuerAttrs: intermediateCert.subject.attributes,
      issuerKey: intermediateCert._keyPair.privateKey,
      notBefore: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days in future
      notAfter: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      extensions: [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true }
      ]
    });

    const chain = [futureLeaf, intermediateCert];
    const result = pki.verifyCertificateChain(caStore, chain, {
      validityCheckDate: null
    });
    assert.strictEqual(result, true);
  });

  it('should throw TypeError for an empty chain', function () {
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, []);
    }, err => err instanceof TypeError);
  });

  it('should verify a self‑signed root that is trusted', function () {
    const selfRootAttrs = cnAttr('Self‑Signed Root');
    const selfRoot = createCertificate({
      subjectAttrs: selfRootAttrs,
      issuerAttrs: selfRootAttrs,
      extensions: [{ name: 'basicConstraints', cA: true }]
    });

    const store = pki.createCaStore([selfRoot]);
    const chain = [selfRoot];
    const result = pki.verifyCertificateChain(store, chain);
    assert.strictEqual(result, true);
  });

  it('should accept a legacy verify callback (function as third argument)', function () {
    const chain = [leafCert, intermediateCert];
    // legacy signature: (caStore, chain, verifyFn)
    const result = pki.verifyCertificateChain(caStore, chain, function (verified) {
      return verified;
    });
    assert.strictEqual(result, true);
  });

  it('should throw TypeError when caStore is null', function () {
    const chain = [leafCert, intermediateCert];
    assert.throws(
      () => pki.verifyCertificateChain(null, chain),
      err => err instanceof TypeError
    );
  });

  it('should throw TypeError when chain contains a non‑certificate', function () {
    const chain = ['not a certificate'];
    assert.throws(
      () => pki.verifyCertificateChain(caStore, chain),
      err => err instanceof TypeError
    );
  });

  it('should propagate errors thrown by the verify callback', function () {
    const chain = [leafCert, intermediateCert];
    const options = {
      verify: function () {
        throw new Error('callback failure');
      }
    };
    assert.throws(
      () => pki.verifyCertificateChain(caStore, chain, options),
      err => err instanceof Error && err.message === 'callback failure'
    );
  });

  it('should throw TypeError when verify option is not a function', function () {
    const chain = [leafCert, intermediateCert];
    const options = { verify: 12345 };
    assert.throws(
      () => pki.verifyCertificateChain(caStore, chain, options),
      err => err instanceof TypeError
    );
  });

  it('should not throw when validityCheckDate is not a Date (forge ignores it)', function () {
    const chain = [leafCert, intermediateCert];
    const options = { validityCheckDate: 'not-a-date' };
    // forge treats a non‑Date as “no date check”, so verification should succeed
    const result = pki.verifyCertificateChain(caStore, chain, options);
    assert.strictEqual(result, true);
  });
});
