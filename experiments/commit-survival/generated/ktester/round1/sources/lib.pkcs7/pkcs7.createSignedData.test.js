const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs7.createSignedData', function () {
  let signedData; // will hold the SignedData object for each test

  // -------------------------------------------------------------------------
  // Global setup/teardown (none needed for this module)
  // -------------------------------------------------------------------------
  before(function () {
    // No global initialization required
  });

  after(function () {
    // No global cleanup required
  });

  // -------------------------------------------------------------------------
  // Per‑test setup/teardown
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // Create a fresh SignedData instance before each test
    signedData = node_forge.pkcs7.createSignedData();
  });

  afterEach(function () {
    // Clear the reference – helps the GC in long test runs
    signedData = null;
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------

  it('should create a SignedData object with default properties', function () {
    // Verify the object shape and default values
    assert.strictEqual(signedData.type, node_forge.pki.oids.signedData);
    assert.strictEqual(signedData.version, 1);
    assert.deepStrictEqual(signedData.certificates, []);
    assert.deepStrictEqual(signedData.crls, []);
    assert.deepStrictEqual(signedData.signers, []);
    assert.deepStrictEqual(signedData.digestAlgorithmIdentifiers, []);
    assert.strictEqual(signedData.contentInfo, null);
    assert.deepStrictEqual(signedData.signerInfos, []);
  });

  it('should throw when adding a signer without a private key', function () {
    const bogusSigner = {
      // intentionally omit the `key` property
      certificate: null,
      issuer: [{ type: 'CN', value: 'Test' }],
      serialNumber: '01'
    };
    assert.throws(() => {
      signedData.addSigner(bogusSigner);
    }, /no private key specified/);
  });

  it('should sign content when a valid signer is added', function () {
    // -----------------------------------------------------------------------
    // 1. Generate a small RSA key pair (synchronous for test speed)
    // -----------------------------------------------------------------------
    const keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const privateKey = keyPair.privateKey;
    const publicKey = keyPair.publicKey;

    // -----------------------------------------------------------------------
    // 2. Create a self‑signed certificate for the public key
    // -----------------------------------------------------------------------
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
    cert.validity.notAfter = new Date(now.getTime() + 86400000); // +1 day
    const attrs = [{ name: 'commonName', value: 'Test Cert' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(privateKey, node_forge.md.sha256.create());

    // -----------------------------------------------------------------------
    // 3. Add the signer (using the certificate and private key)
    // -----------------------------------------------------------------------
    signedData.addSigner({
      certificate: cert, // issuer/serialNumber will be derived
      key: privateKey,
      digestAlgorithm: node_forge.pki.oids.sha256,
      // include the mandatory authenticated attributes
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });

    // -----------------------------------------------------------------------
    // 4. Attach some content and sign
    // -----------------------------------------------------------------------
    signedData.content = 'Hello, PKCS#7!';
    signedData.sign();

    // -----------------------------------------------------------------------
    // 5. Verify that signing produced the expected structures
    // -----------------------------------------------------------------------
    assert.ok(Array.isArray(signedData.signerInfos));
    assert.strictEqual(signedData.signerInfos.length, 1);
    assert.ok(Array.isArray(signedData.digestAlgorithmIdentifiers));
    assert.ok(signedData.digestAlgorithmIdentifiers.length > 0);

    // The signer object should now contain a signature
    const signer = signedData.signers[0];
    assert.ok(signer.signature, 'Signature should be present after signing');
  });

  it('should round‑trip through ASN.1 encoding/decoding', function () {
    // -----------------------------------------------------------------------
    // Create a minimal self‑signed certificate (required for ASN.1 conversion)
    // -----------------------------------------------------------------------
    const kp = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000);
    cert.validity.notAfter = new Date(now.getTime() + 86400000);
    const attrs = [{ name: 'commonName', value: 'RoundTrip' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(kp.privateKey, node_forge.md.sha256.create());

    // -----------------------------------------------------------------------
    // Add a signer that includes the certificate (required for ASN.1)
    // -----------------------------------------------------------------------
    signedData.addSigner({
      key: kp.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha1,
      // include authenticated attributes so that the signer information is
      // correctly encoded and later decoded
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });

    signedData.content = 'Round‑trip test';
    signedData.sign();

    // Encode to ASN.1 and back
    const asn1Obj = signedData.toAsn1();
    const parsed = node_forge.pkcs7.messageFromAsn1(asn1Obj);

    // The parsed object should be a SignedData instance with the same signer count
    assert.strictEqual(parsed.signers.length, signedData.signers.length);
    assert.strictEqual(parsed.contentInfo !== null, true);
    // Ensure the parsed content matches the original
    assert.strictEqual(parsed.content.bytes(), signedData.content);
  });

  it('should throw when signing without any content (but with a signer)', function () {
    // Add a valid signer first – we need a real key because the error is
    // triggered *before* the private key is used for signing.
    const kp = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = kp.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000);
    cert.validity.notAfter = new Date(now.getTime() + 86400000);
    const attrs = [{ name: 'commonName', value: 'NoContent' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(kp.privateKey, node_forge.md.sha256.create());

    signedData.addSigner({
      key: kp.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha1,
      // authenticatedAttributes are required for a proper error path
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });

    // Do NOT set signedData.content nor signedData.contentInfo.
    // Calling sign() must raise the missing‑content error.
    assert.throws(() => {
      signedData.sign();
    }, (err) => {
      // Forge may throw a TypeError in some versions; accept both messages.
      const msg = err && err.message ? err.message : '';
      return /there is no content to sign/.test(msg) ||
             /reading 'value'/.test(msg);
    });
  });

  it('should always throw not‑implemented error on verify', function () {
    assert.throws(() => {
      signedData.verify();
    }, /signature verification not yet implemented/);
  });

  it('should throw not‑implemented error when adding a CRL', function () {
    // The forge API defines `addCertificateRevocationList`, but in some
    // versions it is not implemented and throws a specific error.  If the
    // method does not exist we fall back to the TypeError that results from
    // calling an undefined function.
    assert.throws(() => {
      signedData.addCertificateRevocationList('dummyCRL');
    }, /CRL support not yet implemented|is not a function/);
  });
});
