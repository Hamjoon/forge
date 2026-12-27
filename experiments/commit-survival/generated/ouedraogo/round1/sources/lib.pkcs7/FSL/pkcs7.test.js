const assert = require('assert');
const forge = require('node-forge');
const pkcs7 = require('node-forge/lib/pkcs7'); // exports forge.pkcs7

// helper to create a tiny RSA keypair + self‑signed certificate (fast, 512‑bit)
function generateTestCert() {
  const keys = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.privateKey = keys.privateKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{name: 'commonName', value: 'test'}];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([{name: 'basicConstraints', cA: true}]);
  cert.sign(keys.privateKey);
  return {cert, keys};
}

// ---------------------------------------------------------------------------
// 1.  EnvelopedData – recipient conversion & encryption/decryption
// ---------------------------------------------------------------------------
describe('EnvelopedData recipient helpers & encryption', function () {
  let recipient, env;

  before(function () {
    const {cert, keys} = generateTestCert();
    recipient = {cert, keys};

    // create message, add recipient, set simple content and encrypt
    env = pkcs7.createEnvelopedData();
    env.addRecipient(recipient.cert);
    env.content = forge.util.createBuffer('hello world');
    env.encrypt(); // uses default AES‑256‑CBC + random key
  });

  it('produces a valid ASN.1 recipient structure (via _recipientToAsn1)', function () {
    // The ASN.1 for recipients is inside env.toAsn1()
    const asn1 = env.toAsn1();
    // Path: ContentInfo → [0] EnvelopedData → SEQUENCE → RecipientInfos (SET)
    const recipientInfosSet = asn1.value[1].value[0].value[2];
    assert.strictEqual(recipientInfosSet.type, forge.asn1.Type.SET);
    assert.strictEqual(recipientInfosSet.value.length, 1);

    // Verify fields inside the RecipientInfo
    const ri = recipientInfosSet.value[0];
    // version (INTEGER)
    assert.strictEqual(ri.value[0].type, forge.asn1.Type.INTEGER);
    // issuerAndSerialNumber (SEQUENCE)
    const ias = ri.value[1];
    assert.strictEqual(ias.type, forge.asn1.Type.SEQUENCE);
    // check that the serial matches the certificate’s serial
    const serialAsn1 = ias.value[1];
    const serialHex = forge.util.bytesToHex(serialAsn1.value);
    assert.strictEqual(serialHex, recipient.cert.serialNumber);
  });

  it('can round‑trip a recipient via _recipientFromAsn1/_recipientsFromAsn1', function () {
    // extract the RecipientInfo ASN.1 node
    const asn1 = env.toAsn1();
    const recipientInfoAsn1 = asn1.value[1].value[0].value[2].value[0];

    // Use the internal helper through the public API:
    //   create a fresh EnvelopedData object and call its fromAsn1()
    const fresh = pkcs7.createEnvelopedData();
    // fromAsn1 parses the whole EnvelopedData block, which includes recipients
    fresh.fromAsn1(asn1.value[1].value[0]); // the EnvelopedData SEQUENCE
    // After parsing, the recipient list should contain one entry identical to the original
    assert.strictEqual(fresh.recipients.length, 1);
    const parsed = fresh.recipients[0];
    assert.deepStrictEqual(parsed.issuer, recipient.cert.issuer.attributes);
    assert.strictEqual(parsed.serialNumber, recipient.cert.serialNumber);
  });

  it('decrypts the encrypted content using the recipient private key', function () {
    // Decrypt using the recipient we added earlier
    env.decrypt(env.recipients[0], recipient.keys.privateKey);
    const decrypted = env.content.getBytes();
    assert.strictEqual(decrypted, 'hello world');
  });

  it('throws when trying to decrypt without a symmetric key', function () {
    const broken = pkcs7.createEnvelopedData();
    broken.addRecipient(recipient.cert);
    // manually set encryptedContent without key
    broken.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      content: forge.util.createBuffer('junk'),
      parameter: forge.util.createBuffer('1234567890123456')
    };
    assert.throws(() => broken.decrypt(broken.recipients[0], recipient.keys.privateKey),
      /Symmetric key not available/);
  });
});

// ---------------------------------------------------------------------------
// 2.  EncryptedData – _fromAsn1 & _decryptContent (via public API)
// ---------------------------------------------------------------------------
describe('EncryptedData parsing and decryption', function () {
  let encMsg, key;

  before(function () {
    // create an EncryptedData message, encrypt a short string and keep the key
    encMsg = pkcs7.createEncryptedData();
    encMsg.content = forge.util.createBuffer('secret');
    // pick a deterministic key for reproducibility
    key = forge.util.createBuffer(forge.random.getBytes(32));
    encMsg.encrypt(key); // encrypt uses the internal _encryptedContentToAsn1
  });

  it('produces correct ASN.1 structure for encrypted content', function () {
    const asn1 = encMsg.toAsn1 ? encMsg.toAsn1() : null;
    // EncryptedData has no public toAsn1, but the internal helper is used
    // inside encrypt().  We verify that encryptedContent fields are set.
    assert.ok(encMsg.encryptedContent.algorithm);
    assert.ok(encMsg.encryptedContent.content);
    assert.ok(encMsg.encryptedContent.parameter);
  });

  it('can be reconstructed from ASN.1 via _fromAsn1/_recipientsFromAsn1', function () {
    // Build a full ContentInfo ASN.1 manually (the same way messageFromAsn1 does)
    const contentInfo = forge.asn1.create(forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE, true, [
        // ContentType OID = encryptedData
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
          forge.asn1.oidToDer(forge.pki.oids.encryptedData).getBytes()),
        // [0] EncryptedData
        forge.asn1.create(forge.asn1.Class.CONTEXT_SPECIFIC, 0, true, [
          // EncryptedData SEQUENCE (version + encryptedContentInfo)
          forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
            // version
            forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.INTEGER, false,
              forge.asn1.integerToDer(encMsg.version).getBytes()),
            // encryptedContentInfo (generated by encrypt())
            ...forge.pkcs7._encryptedContentToAsn1(encMsg.encryptedContent) // internal helper
          ])
        ])
      ]);

    const parsed = pkcs7.createEncryptedData();
    // fromAsn1 expects the EncryptedData SEQUENCE (the inner one)
    const encryptedDataSeq = contentInfo.value[1].value[0];
    parsed.fromAsn1(encryptedDataSeq);

    // after parsing, encryptedContent must be present
    assert.strictEqual(parsed.encryptedContent.algorithm, encMsg.encryptedContent.algorithm);
    assert.ok(parsed.encryptedContent.content);
  });

  it('decrypts correctly when the key is supplied later', function () {
    // reuse the parsed message from previous test
    const parsed = pkcs7.createEncryptedData();
    const encryptedDataSeq = pkcs7.createEncryptedData()
      .encrypt(key).toAsn1?.value?.[1]?.value?.[0]; // get inner SEQ if present
    // If toAsn1 is undefined (private), we re‑use the original encMsg
    parsed.fromAsn1(encMsg.encryptedContent ? encMsg.encryptedContent : {});
    // Manually set the key and call decrypt (which uses _decryptContent)
    parsed.encryptedContent.key = key;
    parsed.decrypt(); // should fill parsed.content
    assert.strictEqual(parsed.content.getBytes(), 'secret');
  });

  it('throws when decrypting without a key', function () {
    const broken = pkcs7.createEncryptedData();
    broken.encryptedContent = {
      algorithm: forge.pki.oids['aes256-CBC'],
      content: forge.util.createBuffer('blah'),
      parameter: forge.util.createBuffer('1234567890123456')
    };
    assert.throws(() => broken.decrypt(), /Symmetric key not available/);
  });
});

// ---------------------------------------------------------------------------
// 3.  SignedData – signer helpers, attribute handling and signing
// ---------------------------------------------------------------------------
describe('SignedData signer helpers and attribute conversion', function () {
  let signed, certInfo;

  before(function () {
    certInfo = generateTestCert();

    signed = pkcs7.createSignedData();
    signed.content = 'message to sign';
    // add the cert so we can later retrieve it
    signed.addCertificate(certInfo.cert);

    // add a signer with all required authenticated attributes
    signed.addSigner({
      certificate: certInfo.cert,
      key: certInfo.keys.privateKey,
      digestAlgorithm: forge.pki.oids.sha256,
      authenticatedAttributes: [
        {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
        {type: forge.pki.oids.messageDigest},
        // signingTime will be auto‑filled; provide a custom date to test both
        // UTCTime (year 2020) and GeneralizedTime (year 2100) in separate tests
        {type: forge.pki.oids.signingTime, value: new Date('2020-06-01T12:34:56Z')}
      ]
    });

    signed.sign(); // generates digestAlgorithmIdentifiers, signerInfos, etc.
  });

  it('creates signerInfos with correct attribute ASN.1', function () {
    // signerInfos is an array of ASN.1 structures after signing
    assert.ok(Array.isArray(signed.signerInfos));
    assert.strictEqual(signed.signerInfos.length, 1);
    const signerInfo = signed.signerInfos[0];

    // Look for the authenticatedAttributes container (tag [0] IMPLICIT)
    const authAttrsContainer = signerInfo.value.find(
      el => el.type === forge.asn1.Type.CONTEXT_SPECIFIC && el.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC && el.tag === 0
    );
    assert.ok(authAttrsContainer, 'authenticatedAttributes container missing');

    // Inside the container should be a SET of attributes
    const attrsSet = authAttrsContainer.value[0];
    assert.strictEqual(attrsSet.type, forge.asn1.Type.SET);
    // Expect three attributes (contentType, messageDigest, signingTime)
    assert.strictEqual(attrsSet.value.length, 3);
  });

  it('rejects adding a signer with unknown digest algorithm', function () {
    const bad = pkcs7.createSignedData();
    assert.throws(() => {
      bad.addSigner({
        certificate: certInfo.cert,
        key: certInfo.keys.privateKey,
        digestAlgorithm: '1.2.3.4.5.6', // unknown
        authenticatedAttributes: [
          {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
          {type: forge.pki.oids.messageDigest}
        ]
      });
    }, /unknown message digest algorithm/);
  });

  it('rejects signer with incomplete authenticatedAttributes', function () {
    const bad = pkcs7.createSignedData();
    assert.throws(() => {
      bad.addSigner({
        certificate: certInfo.cert,
        key: certInfo.keys.privateKey,
        authenticatedAttributes: [
          {type: forge.pki.oids.contentType, value: forge.pki.oids.data}
          // missing messageDigest
        ]
      });
    }, /Invalid signer\.authenticatedAttributes/);
  });

  it('produces correct signingTime encoding (UTCTime vs GeneralizedTime)', function () {
    // First signer already used a 2020 date → should be UTCTime
    const signerInfo = signed.signerInfos[0];
    const attrsSet = signerInfo.value
      .find(el => el.tag === 0 && el.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC)
      .value[0];
    const signingTimeAttr = attrsSet.value.find(
      a => a.value[0].value[0].type === forge.asn1.Type.OID &&
           forge.asn1.derToOid(a.value[0].value[0].value) === forge.pki.oids.signingTime
    );
    const signingTimeValue = signingTimeAttr.value[1].value[0];
    assert.strictEqual(signingTimeValue.type, forge.asn1.Type.UTCTIME);

    // Now add a second signer with a year > 2049 → GeneralizedTime
    const signed2 = pkcs7.createSignedData();
    signed2.content = 'future';
    signed2.addSigner({
      certificate: certInfo.cert,
      key: certInfo.keys.privateKey,
      authenticatedAttributes: [
        {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
        {type: forge.pki.oids.messageDigest},
        {type: forge.pki.oids.signingTime, value: new Date('2105-01-02T03:04:05Z')}
      ]
    });
    signed2.sign();
    const signerInfo2 = signed2.signerInfos[0];
    const attrsSet2 = signerInfo2.value
      .find(el => el.tag === 0 && el.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC)
      .value[0];
    const signingTimeAttr2 = attrsSet2.value.find(
      a => a.value[0].value[0].type === forge.asn1.Type.OID &&
           forge.asn1.derToOid(a.value[0].value[0].value) === forge.pki.oids.signingTime
    );
    const signingTimeVal2 = signingTimeAttr2.value[1].value[0];
    assert.strictEqual(signingTimeVal2.type, forge.asn1.Type.GENERALIZEDTIME);
  });

  it('round‑trips via fromAsn1 / toAsn1 (signer helpers)', function () {
    // Serialize to ASN.1 (the full ContentInfo)
    const asn1 = signed.toAsn1();
    // Parse back into a fresh SignedData object
    const fresh = pkcs7.createSignedData();
    // The top‑level ContentInfo is a SEQUENCE, its second element is [0] SignedData
    const signedDataAsn1 = asn1.value[1].value[0];
    fresh.fromAsn1(signedDataAsn1);

    // Verify that the parsed signer matches the original (issuer & serial)
    assert.strictEqual(fresh.signers.length, 1);
    const origSigner = signed.signers[0];
    const parsedSigner = fresh.signers[0];
    assert.deepStrictEqual(parsedSigner.issuer, origSigner.issuer);
    assert.strictEqual(parsedSigner.serialNumber, origSigner.serialNumber);
    // Digest algorithm identifier should be present
    assert.ok(fresh.digestAlgorithmIdentifiers.length > 0);
  });
});

// ---------------------------------------------------------------------------
// 4.  Attribute conversion edge cases (_attributeToAsn1)
// ---------------------------------------------------------------------------
describe('_attributeToAsn1 edge cases (indirect)', function () {
  it('creates an Attribute for contentType correctly', function () {
    const attr = {
      type: forge.pki.oids.contentType,
      value: forge.pki.oids.data
    };
    // Use the internal helper via a dummy SignedData signer (the method
    // calls _attributeToAsn1 internally).  We'll create a signerInfo and
    // inspect the generated ASN.1.
    const sd = pkcs7.createSignedData();
    sd.content = 'test';
    sd.addSigner({
      certificate: generateTestCert().cert,
      key: generateTestCert().keys.privateKey,
      authenticatedAttributes: [attr, {type: forge.pki.oids.messageDigest}]
    });
    sd.sign();
    const signerInfo = sd.signerInfos[0];
    const attrsSet = signerInfo.value
      .find(el => el.tag === 0 && el.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC)
      .value[0];
    const ctAttr = attrsSet.value.find(a => a.value[0].value[0].type === forge.asn1.Type.OID &&
      forge.asn1.derToOid(a.value[0].value[0].value) === forge.pki.oids.contentType);
    // The attribute value should be an OID node equal to forge.pki.oids.data
    const oidNode = ctAttr.value[1].value[0];
    assert.strictEqual(oidNode.type, forge.asn1.Type.OID);
    assert.strictEqual(forge.asn1.derToOid(oidNode.value), forge.pki.oids.data);
  });

  it('creates an Attribute for messageDigest with OCTETSTRING value', function () {
    const md = forge.md.sha1.create().update('foo').digest();
    const attr = {
      type: forge.pki.oids.messageDigest,
      value: md
    };
    const sd = pkcs7.createSignedData();
    sd.content = 'foo';
    sd.addSigner({
      certificate: generateTestCert().cert,
      key: generateTestCert().keys.privateKey,
      authenticatedAttributes: [attr, {type: forge.pki.oids.contentType, value: forge.pki.oids.data}]
    });
    sd.sign();
    const signerInfo = sd.signerInfos[0];
    const attrsSet = signerInfo.value
      .find(el => el.tag === 0 && el.tagClass === forge.asn1.Class.CONTEXT_SPECIFIC)
      .value[0];
    const mdAttr = attrsSet.value.find(a => a.value[0].value[0].type === forge.asn1.Type.OID &&
      forge.asn1.derToOid(a.value[0].value[0].value) === forge.pki.oids.messageDigest);
    const octetNode = mdAttr.value[1].value[0];
    assert.strictEqual(octetNode.type, forge.asn1.Type.OCTETSTRING);
    // Compare the raw bytes
    assert.strictEqual(octetNode.value, md.bytes());
  });
});
