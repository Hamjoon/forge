const assert = require('assert');
const forge = require('node-forge');
const pki = forge.pki;
const asn1 = forge.asn1;

/**
 * Helper that creates a certificate.
 *
 * @param {Object} opts
 *   - {Boolean} isCA          – true for a CA certificate.
 *   - {Object}  issuerCert    – certificate that signs this one (null for self‑signed).
 *   - {Object}  issuerKey     – private key of the issuer (null for self‑signed).
 *   - {Object}  subjectKey    – public key for the new certificate.
 *   - {Number}  yearsValid    – validity period in years.
 *   - {Array}   extensions    – extra extensions (optional).
 * @returns {Object} the generated certificate.
 */
function createCertificate(opts) {
  const cert = pki.createCertificate();
  cert.serialNumber = (Math.floor(Math.random() * 0xffffff)).toString(16);
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(
    cert.validity.notBefore.getFullYear() + (opts.yearsValid || 1)
  );

  const attrs = [
    {name: 'commonName', value: opts.commonName || 'test'},
    {name: 'countryName', value: 'US'},
    {shortName: 'ST', value: 'California'},
    {name: 'localityName', value: 'San Francisco'},
    {name: 'organizationName', value: 'Node Forge Test'},
    {shortName: 'OU', value: 'Test Unit'}
  ];
  cert.setSubject(attrs);
  cert.setIssuer(
    (opts.issuerCert && opts.issuerCert.issuer)
      ? opts.issuerCert.issuer.attributes
      : attrs
  );

  cert.publicKey = opts.subjectKey;

  const extensions = [];

  if (opts.isCA) {
    extensions.push({
      name: 'basicConstraints',
      cA: true,
      pathLenConstraint: opts.pathLenConstraint !== undefined ? opts.pathLenConstraint : 3
    });
    extensions.push({
      name: 'keyUsage',
      keyCertSign: true,
      cRLSign: true,
      critical: true
    });
  } else {
    extensions.push({
      name: 'basicConstraints',
      cA: false,
      critical: true
    });
    extensions.push({
      name: 'keyUsage',
      digitalSignature: true,
      keyEncipherment: true,
      critical: true
    });
  }

  if (Array.isArray(opts.extensions)) {
    extensions.push(...opts.extensions);
  }

  cert.setExtensions(extensions);

  // sign with the issuer's private key (or the subject's private key for self‑signed)
  const signingKey = opts.issuerKey || opts.subjectKey;
  cert.sign(signingKey);
  return cert;
}

/**
 * Helper that returns a PEM string for a certificate.
 */
function certToPem(cert) {
  return pki.certificateToPem(cert);
}

/**
 * Helper that builds a CA store containing the supplied root certificates.
 */
function buildCaStore(rootCerts) {
  const pemArray = rootCerts.map(certToPem);
  return pki.createCaStore(pemArray);
}

/**
 * Helper that extracts the error code from a thrown verification error.
 */
function getErrorCode(err) {
  return err && err.error ? err.error : null;
}

/* -------------------------------------------------------------------------- */

describe('pki.verifyCertificateChain', function () {
  // certificates that will be reused across tests
  let rootKey, rootCert;
  let intermediateKey, intermediateCert;
  let leafKey, leafCert;
  let caStore;

  before(function () {
    // generate a small RSA key pair for speed (512 bits is enough for the test)
    rootKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const rootPub = pki.rsa.setPublicKey(rootKey.n, rootKey.e);
    rootCert = createCertificate({
      isCA: true,
      issuerCert: null,
      // use the private key for signing the self‑signed root
      issuerKey: rootKey,
      subjectKey: rootPub,
      commonName: 'Root CA'
    });

    intermediateKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const interPub = pki.rsa.setPublicKey(intermediateKey.n, intermediateKey.e);
    intermediateCert = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: interPub,
      commonName: 'Intermediate CA'
    });

    leafKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const leafPub = pki.rsa.setPublicKey(leafKey.n, leafKey.e);
    leafCert = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafPub,
      commonName: 'Leaf Cert'
    });

    // build a CA store that trusts only the root
    caStore = buildCaStore([rootCert]);
  });

  it('should verify a valid certificate chain', function () {
    const chain = [leafCert, intermediateCert, rootCert];
    const result = pki.verifyCertificateChain(caStore, chain);
    assert.strictEqual(result, true);
  });

  it('should reject a chain with an unknown intermediate (unknown_ca)', function () {
    // create a second intermediate that is NOT in the CA store
    const rogueKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const roguePub = pki.rsa.setPublicKey(rogueKey.n, rogueKey.e);
    const rogueIntermediate = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: roguePub,
      commonName: 'Rogue Intermediate'
    });

    const rogueLeaf = createCertificate({
      isCA: false,
      issuerCert: rogueIntermediate,
      issuerKey: rogueKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Rogue Leaf'
    });

    const chain = [rogueLeaf, rogueIntermediate, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.unknown_ca);
  });

  it('should reject an expired certificate (certificate_expired)', function () {
    // make leaf validity end yesterday
    const now = new Date();
    leafCert.validity.notBefore = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    leafCert.validity.notAfter = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

    const chain = [leafCert, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.certificate_expired);
  });

  it('should reject a certificate with an unsupported critical extension', function () {
    // add a made‑up critical extension to the leaf
    const unknownExt = {
      id: '1.2.3.4.5.6',          // OID not known to forge
      critical: true,
      value: asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '00')
    };
    leafCert.extensions.push(unknownExt);
    // re‑sign leaf to keep signature consistent with new extensions
    leafCert.sign(intermediateKey);

    const chain = [leafCert, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.unsupported_certificate);
  });

  it('should allow a custom verify callback to reject the chain', function () {
    const chain = [leafCert, intermediateCert, rootCert];
    const options = {
      verify: function (verified, depth, certs) {
        // reject the leaf (depth 0) with a custom error
        if (depth === 0) {
          return {error: 'custom_reject', message: 'Leaf rejected by callback'};
        }
        return verified;
      }
    };
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => err.error === 'custom_reject' && err.message === 'Leaf rejected by callback');
  });

  it('should allow a custom verify callback to reject the chain (boolean false)', function () {
    const chain = [leafCert, intermediateCert, rootCert];
    const options = {
      verify: function (verified, depth, certs) {
        return false; // reject everything
      }
    };
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => {
      const code = getErrorCode(err);
      return code === pki.certificateError.bad_certificate &&
        err.message === 'The application rejected the certificate.';
    });
  });

  it('should allow a custom verify callback to reject with a custom object', function () {
    const chain = [leafCert];
    const options = {
      verify: function (vfd, depth, certs) {
        return {
          error: pki.certificateError.certificate_revoked,
          message: 'Certificate has been revoked'
        };
      }
    };
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => {
      return err.error === pki.certificateError.certificate_revoked &&
        err.message === 'Certificate has been revoked';
    });
  });

  it('should allow a custom verify callback to reject with a string error', function () {
    const chain = [leafCert];
    const options = {
      verify: function (vfd, depth, certs) {
        return 'custom_error_code';
      }
    };
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => {
      return err.error === 'custom_error_code' &&
        err.message === 'The application rejected the certificate.';
    });
  });

  it('should support legacy signature – options passed as a function', function () {
    const chain = [leafCert];
    const result = pki.verifyCertificateChain(caStore, chain, (vfd, depth, certs) => true);
    assert.strictEqual(result, true);
  });

  it('should bypass validity check when validityCheckDate is null', function () {
    // create an expired leaf (same as earlier)
    const now = new Date();
    const expiredLeaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Expired leaf (bypass)'
    });
    expiredLeaf.validity.notBefore = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    expiredLeaf.validity.notAfter = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

    const chain = [expiredLeaf, rootCert];
    const options = {validityCheckDate: null};
    const result = pki.verifyCertificateChain(caStore, chain, options);
    assert.strictEqual(result, true);
  });

  it('should accept an empty chain (anonymous endpoint)', function () {
    const result = pki.verifyCertificateChain(caStore, [], undefined);
    assert.strictEqual(result, true);
  });

  it('should verify a self‑signed root that is trusted in the CA store', function () {
    const selfSignedRoot = createCertificate({
      isCA: true,
      issuerCert: null,
      // sign with the private key, not the public key
      issuerKey: rootKey,
      subjectKey: pki.rsa.setPublicKey(rootKey.n, rootKey.e),
      commonName: 'Self‑Signed Root'
    });
    const store = buildCaStore([selfSignedRoot]);
    const chain = [selfSignedRoot];
    const result = pki.verifyCertificateChain(store, chain);
    assert.strictEqual(result, true);
  });

  it('should succeed when multiple possible parents – first fails, second succeeds', function () {
    // mock CA store that returns two issuers for the leaf
    const goodKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const goodPub = pki.rsa.setPublicKey(goodKey.n, goodKey.e);
    const goodIssuer = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: goodPub,
      commonName: 'Good Issuer'
    });

    const badKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const badPub = pki.rsa.setPublicKey(badKey.n, badKey.e);
    const badIssuer = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: badPub,
      commonName: 'Bad Issuer'
    });

    // leaf signed by the good issuer
    const leaf = createCertificate({
      isCA: false,
      issuerCert: goodIssuer,
      issuerKey: goodKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf for multi‑parent test'
    });

    const mockStore = {
      getIssuer: function (cert) {
        // return an array – first one will fail verification, second will succeed
        return [badIssuer, goodIssuer];
      },
      hasCertificate: function () { return false; }
    };

    const chain = [leaf];
    const result = pki.verifyCertificateChain(mockStore, chain);
    assert.strictEqual(result, true);
  });

  it('should treat a non‑critical unknown extension as harmless', function () {
    const nonCriticalExt = {
      id: '1.2.3.4.5.6',
      critical: false,
      value: asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '00')
    };
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf with non‑critical unknown ext'
    });
    leaf.extensions.push(nonCriticalExt);
    leaf.sign(intermediateKey); // re‑sign after mutation

    const chain = [leaf, intermediateCert, rootCert];
    const result = pki.verifyCertificateChain(caStore, chain);
    assert.strictEqual(result, true);
  });

  it('should reject when the issuer DN does not match the parent subject', function () {
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf with bad issuer DN'
    });
    // corrupt the issuer DN (change CN)
    leaf.issuer.attributes[0].value = 'Totally Wrong';

    const chain = [leaf, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.bad_certificate);
  });

  it('should reject a CA certificate whose keyUsage.keyCertSign is false', function () {
    const badCA = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: pki.rsa.setPublicKey(intermediateKey.n, intermediateKey.e),
      commonName: 'CA with bad keyUsage'
    });
    // replace keyUsage extension with one that lacks keyCertSign
    badCA.extensions = badCA.extensions.map(ext => {
      if (ext.name === 'keyUsage') {
        return {name: 'keyUsage', digitalSignature: true, critical: true};
      }
      return ext;
    });
    badCA.sign(rootKey);

    const chain = [badCA];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.bad_certificate);
  });

  it('should reject a CA certificate that has keyUsage but no basicConstraints', function () {
    const badCA = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: pki.rsa.setPublicKey(intermediateKey.n, intermediateKey.e),
      commonName: 'CA missing BC'
    });
    // strip basicConstraints
    badCA.extensions = badCA.extensions.filter(ext => ext.name !== 'basicConstraints');
    badCA.sign(rootKey);

    const chain = [badCA];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.bad_certificate);
  });

  it('should reject a CA certificate whose basicConstraints.cA is false', function () {
    const badCA = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: pki.rsa.setPublicKey(intermediateKey.n, intermediateKey.e),
      commonName: 'CA with cA false'
    });
    // set cA to false
    badCA.extensions = badCA.extensions.map(ext => {
      if (ext.name === 'basicConstraints') {
        ext.cA = false;
      }
      return ext;
    });
    badCA.sign(rootKey);

    const chain = [badCA];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.bad_certificate);
  });

  it('should reject a chain that violates pathLenConstraint', function () {
    // intermediate with pathLenConstraint = 0
    const interZero = createCertificate({
      isCA: true,
      issuerCert: rootCert,
      issuerKey: rootKey,
      subjectKey: pki.rsa.setPublicKey(intermediateKey.n, intermediateKey.e),
      commonName: 'Intermediate (pathLen 0)',
      pathLenConstraint: 0
    });

    // add a second intermediate (normal) between leaf and the zero‑len CA
    const secondInterKey = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
    const secondInterPub = pki.rsa.setPublicKey(secondInterKey.n, secondInterKey.e);
    const secondInter = createCertificate({
      isCA: true,
      issuerCert: interZero,
      issuerKey: intermediateKey,
      subjectKey: secondInterPub,
      commonName: 'Second Intermediate'
    });

    const leaf = createCertificate({
      isCA: false,
      issuerCert: secondInter,
      issuerKey: secondInterKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf for pathLen test'
    });

    const chain = [leaf, secondInter, interZero, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => getErrorCode(err) === pki.certificateError.bad_certificate);
  });

  it('should allow a custom verify callback to override an earlier error (expired cert)', function () {
    const now = new Date();
    const expiredLeaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Expired leaf (override)'
    });
    expiredLeaf.validity.notBefore = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
    expiredLeaf.validity.notAfter = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

    const chain = [expiredLeaf, rootCert];
    const options = {
      validityCheckDate: new Date('2025-01-01'),
      verify: () => true // clear the error
    };
    const result = pki.verifyCertificateChain(caStore, chain, options);
    assert.strictEqual(result, true);
  });

  it('should treat a verify callback returning numeric zero as a rejection', function () {
    const chain = [leafCert];
    const options = {verify: () => 0};
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => {
      return err.error === pki.certificateError.bad_certificate &&
        err.message === 'The application rejected the certificate.';
    });
  });

  it('should accept a verify callback that returns an object with a custom message only', function () {
    const chain = [leafCert];
    const options = {
      verify: () => ({message: 'custom rejection reason'})
    };
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => {
      return err.error === pki.certificateError.bad_certificate &&
        err.message === 'custom rejection reason';
    });
  });

  it('should accept a verify callback that returns an object with a custom error only', function () {
    const chain = [leafCert];
    const options = {
      verify: () => ({error: pki.certificateError.certificate_revoked})
    };
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => {
      return err.error === pki.certificateError.certificate_revoked &&
        err.message === 'The application rejected the certificate.';
    });
  });

  it('should support legacy signature – callback returns object', function () {
    const chain = [leafCert];
    const legacyFn = (vfd, depth, certs) => ({
      error: pki.certificateError.certificate_revoked,
      message: 'revoked by callback'
    });
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, legacyFn);
    }, err => {
      return err.error === pki.certificateError.certificate_revoked &&
        err.message === 'revoked by callback';
    });
  });

  it('should throw TypeError when chain argument is undefined', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-undef
      pki.verifyCertificateChain(caStore, undefined, undefined);
    }, err => err instanceof TypeError && /slice/.test(err.message));
  });

  it('should throw TypeError when caStore argument is null', function () {
    assert.throws(() => {
      pki.verifyCertificateChain(null, [leafCert], undefined);
    }, err => err instanceof TypeError && /getIssuer/.test(err.message));
  });

  it('should throw TypeError when verify callback is not a function', function () {
    const options = {verify: 123};
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, [leafCert], options);
    }, err => err instanceof TypeError && /options.verify is not a function/.test(err.message));
  });

  it('should throw when a certificate has an unknown signature OID', function () {
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf unknown sig OID'
    });
    leaf.signatureOid = '1.2.3.4.5.6.7'; // unknown OID
    leaf.md = null; // force digest creation path

    const chain = [leaf, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err instanceof Error && /Unknown signature OID/.test(err.message));
  });

  it('should throw when RSASSA‑PSS uses an unsupported hash function', function () {
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf RSA‑PSS bad hash'
    });
    leaf.signatureOid = pki.oids['RSASSA-PSS'];
    leaf.signatureParameters = {
      hash: {algorithmOid: '1.2.3.4.5.6'}, // unknown hash OID
      mgf: {algorithmOid: pki.oids.mgf1, hash: {algorithmOid: pki.oids.sha1}},
      saltLength: 20
    };
    leaf.md = null; // force digest creation

    const chain = [leaf, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err instanceof Error && /Unsupported RSASSA-PSS hash function/.test(err.message));
  });

  it('should throw when RSASSA‑PSS uses an unsupported MGF function', function () {
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf RSA‑PSS bad MGF'
    });
    leaf.signatureOid = pki.oids['RSASSA-PSS'];
    leaf.signatureParameters = {
      hash: {algorithmOid: pki.oids.sha1},
      mgf: {algorithmOid: '1.2.3.4.5.6', hash: {algorithmOid: pki.oids.sha1}},
      saltLength: 20
    };
    leaf.md = null;

    const chain = [leaf, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err instanceof Error && /Unsupported MGF function/.test(err.message));
  });

  it('should throw TypeError when caStore.getIssuer returns a non‑certificate', function () {
    const badStore = {
      getIssuer: () => 'notACert',
      hasCertificate: () => false
    };
    const chain = [leafCert];
    assert.throws(() => {
      pki.verifyCertificateChain(badStore, chain);
    }, err => err instanceof TypeError && /parent.verify/.test(err.message));
  });

  it('should throw TypeError when a certificate is missing the extensions property', function () {
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf missing extensions'
    });
    delete leaf.extensions; // remove property

    const chain = [leaf, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err instanceof TypeError && /length/.test(err.message));
  });

  it('should throw TypeError when a certificate is missing the validity property', function () {
    const leaf = createCertificate({
      isCA: false,
      issuerCert: intermediateCert,
      issuerKey: intermediateKey,
      subjectKey: leafCert.publicKey,
      commonName: 'Leaf missing validity'
    });
    delete leaf.validity;

    const chain = [leaf, intermediateCert, rootCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain);
    }, err => err instanceof TypeError && /notBefore/.test(err.message));
  });

  it('should throw TypeError when validityCheckDate is not a Date object', function () {
    const options = {validityCheckDate: '2025-01-01'};
    const chain = [leafCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => err instanceof TypeError && /Invalid comparison/.test(err.message));
  });

  it('should propagate an exception thrown by the verify callback', function () {
    const options = {
      verify: () => {
        throw new Error('callback failure');
      }
    };
    const chain = [leafCert];
    assert.throws(() => {
      pki.verifyCertificateChain(caStore, chain, options);
    }, err => err instanceof Error && err.message === 'callback failure');
  });
});
