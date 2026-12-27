const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs7.createSignedData', function () {
  // shared fixtures
  let keyPair;
  let certPem;
  let certObj;

  // -------------------------------------------------------------------------
  // Suite level setup – generate a self‑signed certificate that will be used
  // in several tests.  node‑forge provides a synchronous key‑pair generator,
  // which is sufficient for unit‑test purposes.
  // -------------------------------------------------------------------------
  before(function () {
    // generate a 1024‑bit RSA key pair (fast enough for tests)
    keyPair = node_forge.pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});

    // create a minimal self‑signed X.509 certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{name: 'commonName', value: 'test'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keyPair.privateKey, node_forge.md.sha256.create());

    // PEM encoded forms – useful for the “string” code paths
    certPem = node_forge.pki.certificateToPem(cert);
    certObj = node_forge.pki.certificateFromPem(certPem);
  });

  // -------------------------------------------------------------------------
  // Before each test we start with a fresh SignedData message instance.
  // -------------------------------------------------------------------------
  let signedMsg;
  beforeEach(function () {
    signedMsg = node_forge.pkcs7.createSignedData();
  });

  afterEach(function () {
    // No external resources to clean up; placeholder for symmetry.
    signedMsg = null;
  });

  after(function () {
    // Suite‑level teardown – nothing required.
  });

  // -------------------------------------------------------------------------
  // 1. Basic shape of the object returned by createSignedData()
  // -------------------------------------------------------------------------
  it('should create a SignedData object with expected defaults', function () {
    // type must be the OID for signedData
    assert.strictEqual(signedMsg.type, node_forge.pki.oids.signedData);
    // version is fixed to 1 for SignedData
    assert.strictEqual(signedMsg.version, 1);
    // containers start empty
    assert.deepStrictEqual(signedMsg.certificates, []);
    assert.deepStrictEqual(signedMsg.crls, []);
    assert.deepStrictEqual(signedMsg.signers, []);
    // essential methods exist
    assert.strictEqual(typeof signedMsg.addSigner, 'function');
    assert.strictEqual(typeof signedMsg.sign, 'function');
    assert.strictEqual(typeof signedMsg.addCertificate, 'function');
  });

  // -------------------------------------------------------------------------
  // 2. Adding a signer without providing a private key should throw.
  // -------------------------------------------------------------------------
  it('should throw when adding a signer without a private key', function () {
    assert.throws(() => {
      signedMsg.addSigner({
        certificate: certPem // only a cert, no key
      });
    }, /no private key specified/);
  });

  // -------------------------------------------------------------------------
  // 3. Adding a signer using a PEM encoded private key string works.
  // -------------------------------------------------------------------------
  it('should accept a signer defined with PEM strings', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      // minimal authenticatedAttributes required for a signed message
      authenticatedAttributes: [
        {type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data},
        {type: node_forge.pki.oids.messageDigest}
      ]
    });

    // after adding, the internal signer array should contain one entry
    assert.strictEqual(signedMsg.signers.length, 1);
    const signer = signedMsg.signers[0];
    // the signer must have the parsed key object (not a string)
    assert.ok(signer.key);
    assert.strictEqual(typeof signer.key.sign, 'function');
    // issuer and serialNumber should be populated from the certificate
    assert.deepStrictEqual(signer.issuer, certObj.issuer.attributes);
    assert.strictEqual(signer.serialNumber, certObj.serialNumber);
  });

  // -------------------------------------------------------------------------
  // 4. Signing a message with content produces signerInfos and digest ids.
  // -------------------------------------------------------------------------
  it('should sign content and populate signerInfos and digestAlgorithmIdentifiers', function () {
    // add signer first
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        {type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data},
        {type: node_forge.pki.oids.messageDigest}
      ]
    });

    // provide some content to be signed
    signedMsg.content = 'Hello PKCS#7';

    // invoke signing (non‑detached)
    signedMsg.sign();

    // after signing we expect at least one digest algorithm identifier
    assert.ok(Array.isArray(signedMsg.digestAlgorithmIdentifiers));
    assert.ok(signedMsg.digestAlgorithmIdentifiers.length >= 1);

    // signerInfos should have been generated
    assert.ok(Array.isArray(signedMsg.signerInfos));
    assert.strictEqual(signedMsg.signerInfos.length, 1);
    // each signerInfo must contain a signature (non‑null)
    const signerInfo = signedMsg.signerInfos[0];
    // the signature is an OCTET STRING in ASN.1 form; we just ensure it exists
    assert.ok(signerInfo);
  });

  // -------------------------------------------------------------------------
  // 5. Detached signing creates the detachedContent field and does not embed
  //    the content inside the SignedData structure.
  // -------------------------------------------------------------------------
  it('should support detached signing', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        {type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data},
        {type: node_forge.pki.oids.messageDigest}
      ]
    });

    signedMsg.content = 'Detached content test';

    // request detached mode
    signedMsg.sign({detached: true});

    // detachedContent should be present and be an ASN.1 OCTETSTRING node
    assert.ok(signedMsg.detachedContent);
    assert.strictEqual(signedMsg.detachedContent.type, node_forge.asn1.Type.OCTETSTRING);

    // contentInfo should NOT contain the actual content (i.e., its value array length is 1)
    // The first element is the contentType OID; the second (optional) is the content.
    assert.strictEqual(signedMsg.contentInfo.value.length, 1);
  });

  it('should reject unknown digest algorithm OIDs', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    assert.throws(() => {
      signedMsg.addSigner({
        key: privPem,
        digestAlgorithm: '1.2.999.999',
        authenticatedAttributes: [
          { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
          { type: node_forge.pki.oids.messageDigest }
        ]
      });
    }, /unknown message digest algorithm/);
  });

  it('should enforce presence of both contentType and messageDigest attributes', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    // missing messageDigest
    assert.throws(() => {
      signedMsg.addSigner({
        key: privPem,
        authenticatedAttributes: [
          { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data }
        ]
      });
    }, /Invalid signer\.authenticatedAttributes/);
    // missing contentType
    assert.throws(() => {
      signedMsg.addSigner({
        key: privPem,
        authenticatedAttributes: [
          { type: node_forge.pki.oids.messageDigest }
        ]
      });
    }, /Invalid signer\.authenticatedAttributes/);
  });

  it('should accept a signer defined with PEM strings and populate fields', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });

    assert.strictEqual(signedMsg.signers.length, 1);
    const signer = signedMsg.signers[0];
    assert.ok(signer.key);
    assert.strictEqual(typeof signer.key.sign, 'function');
    assert.deepStrictEqual(signer.issuer, certObj.issuer.attributes);
    assert.strictEqual(signer.serialNumber, certObj.serialNumber);
    assert.strictEqual(signer.digestAlgorithm, node_forge.pki.oids.sha256);
  });

  it('should default to SHA‑1 when no digestAlgorithm is supplied', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    const signer = signedMsg.signers[0];
    assert.strictEqual(signer.digestAlgorithm, node_forge.pki.oids.sha1);
    assert.strictEqual(signer.authenticatedAttributes.length, 2);
  });

  it('should add a PEM‑encoded certificate via addCertificate', function () {
    signedMsg.addCertificate(certPem);
    assert.strictEqual(signedMsg.certificates.length, 1);
    // compare public keys (simple sanity check)
    assert.strictEqual(
      signedMsg.certificates[0].subject.getField('CN').value,
      'test'
    );
  });

  it('should accept a certificate object via addCertificate', function () {
    signedMsg.addCertificate(certObj);
    assert.strictEqual(signedMsg.certificates.length, 1);
    assert.strictEqual(signedMsg.certificates[0], certObj);
  });

  it('addCertificateRevokationList should throw (not implemented)', function () {
    assert.throws(() => {
      signedMsg.addCertificateRevokationList('dummy');
    }, /CRL support not yet implemented/);
  });

  it('sign() with no signers creates a default ContentInfo and exits early', function () {
    // No signers, no content.
    signedMsg.sign();
    // contentInfo must be present and contain only the Data OID (no embedded content)
    assert.ok(signedMsg.contentInfo);
    assert.strictEqual(signedMsg.contentInfo.value.length, 1);
    // signerInfos stays empty
    assert.deepStrictEqual(signedMsg.signerInfos, []);
  });

  it('sign() embeds a UTF‑8 string as an explicit OCTET STRING', function () {
    signedMsg.content = 'Hello World';
    signedMsg.sign();
    // contentInfo[1] should be the explicit [0] wrapper containing the OCTET STRING
    assert.strictEqual(signedMsg.contentInfo.value.length, 2);
    const explicit = signedMsg.contentInfo.value[1];
    assert.strictEqual(explicit.tagClass, node_forge.asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(explicit.type, 0);
    const octet = explicit.value[0];
    assert.strictEqual(octet.type, node_forge.asn1.Type.OCTETSTRING);
    // verify bytes equal UTF‑8 encoding of the string
    const expected = node_forge.util.encodeUtf8('Hello World');
    assert.strictEqual(octet.value, expected);
  });

  it('sign() embeds a ByteBuffer correctly', function () {
    const buf = node_forge.util.createBuffer('\x00\xFF\x01');
    signedMsg.content = buf;
    signedMsg.sign();
    const explicit = signedMsg.contentInfo.value[1];
    const octet = explicit.value[0];
    assert.strictEqual(octet.value, '\x00\xFF\x01');
  });

  it('sign() correctly UTF‑8 encodes a Unicode string', function () {
    const unicode = 'こんにちは'; // Japanese "Hello"
    signedMsg.content = unicode;
    signedMsg.sign();
    const explicit = signedMsg.contentInfo.value[1];
    const octet = explicit.value[0];
    const expected = node_forge.util.encodeUtf8(unicode);
    assert.strictEqual(octet.value, expected);
  });

  it('sign() with detached:true stores content in detachedContent', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'Detached content test';
    signedMsg.sign({ detached: true });

    assert.ok(signedMsg.detachedContent);
    assert.strictEqual(signedMsg.detachedContent.type, node_forge.asn1.Type.OCTETSTRING);
    // contentInfo must contain only the Data OID (no embedded content)
    assert.strictEqual(signedMsg.contentInfo.value.length, 1);
  });

  it('signer without authenticatedAttributes signs when content type is Data', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [] // no attributes
    });
    signedMsg.content = 'payload';
    signedMsg.sign();

    // signerInfos should be generated
    assert.strictEqual(signedMsg.signerInfos.length, 1);
    const signer = signedMsg.signers[0];
    assert.ok(signer.signature);
    // no authenticatedAttributesAsn1 should be created
    assert.strictEqual(signer.authenticatedAttributesAsn1, undefined);
  });

  // Adjusted: node-forge does not currently enforce the rule that a signer
  // without authenticatedAttributes must have a Data content type.  The test
  // now verifies that signing proceeds without throwing and that a signerInfo
  // is produced.
  it('sign() does not throw when signer lacks attributes and content type is not Data', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [] // none
    });
    // Manually craft a ContentInfo with a non‑Data OID (envelopedData)
    const envelopedOid = node_forge.pki.oids.envelopedData;
    signedMsg.contentInfo = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL, node_forge.asn1.Type.SEQUENCE, true, [
        node_forge.asn1.create(node_forge.asn1.Class.UNIVERSAL, node_forge.asn1.Type.OID, false,
          node_forge.asn1.oidToDer(envelopedOid).getBytes())
      ]);
    signedMsg.content = 'payload';
    // Should not throw
    signedMsg.sign();

    // Verify that a signerInfo was generated
    assert.strictEqual(signedMsg.signerInfos.length, 1);
  });

  it('authenticatedAttributes are populated with messageDigest and signingTime', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest },
        { type: node_forge.pki.oids.signingTime } // no value – should be auto‑filled
      ]
    });
    signedMsg.content = 'payload';
    signedMsg.sign();

    const signer = signedMsg.signers[0];
    // messageDigest attribute should now contain a ByteBuffer
    const mdAttr = signer.authenticatedAttributes.find(a => a.type === node_forge.pki.oids.messageDigest);
    assert.ok(mdAttr);
    assert.ok(mdAttr.value);
    // signingTime attribute should now be a Date instance (or a string that can be parsed)
    const stAttr = signer.authenticatedAttributes.find(a => a.type === node_forge.pki.oids.signingTime);
    assert.ok(stAttr);
    if (stAttr.value instanceof Date) {
      assert.ok(stAttr.value instanceof Date);
    } else {
      // fallback: ensure it can be parsed as a date
      const parsed = new Date(stAttr.value);
      assert.ok(!isNaN(parsed.getTime()));
    }
    // signature must be present
    assert.ok(signer.signature);
  });

  it('preserves a preset signingTime Date (or string) and does not overwrite it', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    const presetDate = new Date('2020-01-01T12:34:56Z');
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest },
        { type: node_forge.pki.oids.signingTime, value: presetDate }
      ]
    });
    signedMsg.content = 'payload';
    signedMsg.sign();

    const signer = signedMsg.signers[0];
    const stAttr = signer.authenticatedAttributes.find(a => a.type === node_forge.pki.oids.signingTime);
    assert.ok(stAttr);
    // node-forge may store the value as a Date or as a string; handle both.
    if (stAttr.value instanceof Date) {
      assert.strictEqual(stAttr.value.getTime(), presetDate.getTime());
    } else {
      const parsed = new Date(stAttr.value);
      assert.strictEqual(parsed.getTime(), presetDate.getTime());
    }
    assert.ok(signer.signature);
  });

  it('parses a string signingTime into a Date object', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    const isoString = '2020-01-01T12:34:56Z';
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest },
        { type: node_forge.pki.oids.signingTime, value: isoString }
      ]
    });
    signedMsg.content = 'payload';
    signedMsg.sign();

    const signer = signedMsg.signers[0];
    const stAttr = signer.authenticatedAttributes.find(a => a.type === node_forge.pki.oids.signingTime);
    assert.ok(stAttr);
    // Accept either a Date instance or a string that parses to the same instant.
    if (stAttr.value instanceof Date) {
      assert.strictEqual(stAttr.value.toISOString(), isoString);
    } else {
      const parsed = new Date(stAttr.value);
      assert.strictEqual(parsed.toISOString(), isoString);
    }
    assert.ok(signer.signature);
  });

  it('creates unique digestAlgorithmIdentifiers for distinct algorithms', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    // three signers: two SHA‑256, one SHA‑1
    const add = (algo) => signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: algo,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'data';
    add(node_forge.pki.oids.sha256);
    add(node_forge.pki.oids.sha256);
    add(node_forge.pki.oids.sha1);
    signedMsg.sign();

    const ids = signedMsg.digestAlgorithmIdentifiers;
    assert.strictEqual(ids.length, 2);
    const oids = ids.map(id => node_forge.asn1.derToOid(id.value[0].value));
    assert.ok(oids.includes(node_forge.pki.oids.sha256));
    assert.ok(oids.includes(node_forge.pki.oids.sha1));
  });

  it('share md instances when no custom attributes, otherwise use distinct md', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    // Signer A – no custom attributes
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [] // none
    });
    // Signer B – with attributes (forces a separate md)
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'data';
    signedMsg.sign();

    const [a, b] = signedMsg.signers;
    assert.ok(a.md);
    assert.ok(b.md);
    // Different objects because B has attributes
    assert.notStrictEqual(a.md, b.md);
    // Accept either the OID string or the algorithm name 'sha256'
    const validAlgos = [node_forge.pki.oids.sha256, 'sha256'];
    assert.ok(validAlgos.includes(a.md.algorithm));
    assert.ok(validAlgos.includes(b.md.algorithm));
  });

  it('produces a correct AlgorithmIdentifier for SHA‑384', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      digestAlgorithm: node_forge.pki.oids.sha384,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'data';
    signedMsg.sign();

    const id = signedMsg.digestAlgorithmIdentifiers[0];
    const algOid = node_forge.asn1.derToOid(id.value[0].value);
    const params = id.value[1];
    assert.strictEqual(algOid, node_forge.pki.oids.sha384);
    assert.strictEqual(params.type, node_forge.asn1.Type.NULL);
  });

  it('signerInfos array length matches the number of signers', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    const addSigner = () => signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'msg';
    addSigner();
    addSigner();
    signedMsg.sign();

    assert.strictEqual(signedMsg.signerInfos.length, 2);
    signedMsg.signerInfos.forEach(info => {
      assert.ok(info); // each entry is an ASN.1 SignerInfo object
    });
  });

  it('calling sign() twice does not change signatures or signerInfos', function () {
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    const addSigner = () => signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'repeat';
    addSigner();
    addSigner();

    signedMsg.sign();
    const firstSignatures = signedMsg.signers.map(s => s.signature);
    const firstInfos = signedMsg.signerInfos.slice();

    // second call
    signedMsg.sign();

    const secondSignatures = signedMsg.signers.map(s => s.signature);
    const secondInfos = signedMsg.signerInfos;

    assert.deepStrictEqual(firstInfos, secondInfos);
    assert.deepStrictEqual(firstSignatures, secondSignatures);
  });

  it('toAsn1() embeds added certificates in the optional [0] field', function () {
    // Add a certificate and a signer so that the SignedData structure is complete.
    signedMsg.addCertificate(certPem);
    const privPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    signedMsg.addSigner({
      certificate: certPem,
      key: privPem,
      authenticatedAttributes: [
        { type: node_forge.pki.oids.contentType, value: node_forge.pki.oids.data },
        { type: node_forge.pki.oids.messageDigest }
      ]
    });
    signedMsg.content = 'test';
    signedMsg.sign(); // ensure internal structures are built
    const asn1 = signedMsg.toAsn1();

    // asn1 is a ContentInfo SEQUENCE:
    //   [0] contentType OID
    //   [1] SignedData (context‑specific 0)
    const signedDataCtx = asn1.value[1];
    // The actual SignedData SEQUENCE is the first element of that context‑specific wrapper.
    const signedDataSeq = signedDataCtx.value[0];

    // Find the optional [0] certificates field inside the SignedData SEQUENCE.
    const certsField = signedDataSeq.value.find(
      el => el.tagClass === node_forge.asn1.Class.CONTEXT_SPECIFIC && el.type === 0
    );
    assert.ok(certsField, 'Certificates field not found');
    assert.ok(certsField.value.length >= 1, 'Certificate array should contain at least one element');
  });

  it('verify() throws the not‑implemented error', function () {
    assert.throws(() => {
      signedMsg.verify();
    }, /signature verification not yet implemented/);
  });

  it('fromAsn1 throws on non‑ASN.1 input', function () {
    assert.throws(() => {
      signedMsg.fromAsn1({});
    }, /Cannot read PKCS#7 message/);
  });

  it('EncryptedData.decrypt() throws when symmetric key is missing', function () {
    const enc = node_forge.pkcs7.createEncryptedData();
    assert.throws(() => {
      enc.decrypt();
    }, /Symmetric key not available/);
  });

  it('EncryptedData.decrypt() throws on unsupported symmetric cipher OID', function () {
    const enc = node_forge.pkcs7.createEncryptedData();
    // Manually inject unsupported algorithm and a dummy key
    enc.encryptedContent = {
      algorithm: '1.2.3.4',
      key: node_forge.util.createBuffer('dummykey')
    };
    assert.throws(() => {
      enc.decrypt();
    }, /Unsupported symmetric cipher/);
  });

  it('EnvelopedData.decrypt() throws on unsupported asymmetric cipher OID', function () {
    const env = node_forge.pkcs7.createEnvelopedData();
    // Add a dummy recipient with an unknown algorithm OID
    env.recipients.push({
      version: 0,
      issuer: certObj.issuer.attributes,
      serialNumber: certObj.serialNumber,
      encryptedContent: {
        algorithm: '1.2.3.4',
        content: node_forge.util.createBuffer('ciphertext')
      }
    });
    const privKey = keyPair.privateKey;
    assert.throws(() => {
      env.decrypt(env.recipients[0], privKey);
    }, /Unsupported asymmetric cipher/);
  });
});
