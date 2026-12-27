**  
/**
 * Mocha test suite for the `node-forge/lib/pkcs7` module.
 *
 * The tests cover:
 *   • All exported functions (signatures & basic behaviour)
 *   • Edge‑case / exception handling for the exported API
 *   • Indirect testing of the internal helper functions by exercising the
 *     public methods that call them.
 *
 * Run with: `mocha pkcs7.test.js`
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7 = require('node-forge/lib/pkcs7');

describe('pkcs7 module – exported API', function () {
  /** -----------------------------------------------------------------------
   *  1. Exported functions and their signatures
   * ------------------------------------------------------------------------ */
  const exported = [
    {name: 'messageFromPem',    signature: '(pem)'},
    {name: 'messageToPem',      signature: '(msg, maxline?)'},
    {name: 'messageFromAsn1',   signature: '(obj)'},
    {name: 'createSignedData',  signature: '()'},
    {name: 'createEncryptedData',signature: '()'},
    {name: 'createEnvelopedData',signature: '()'}
  ];

  it('should expose the expected exported functions', function () {
    exported.forEach(fn => {
      assert.strictEqual(typeof pkcs7[fn.name], 'function',
        `Exported function ${fn.name} missing`);
    });
  });

  /** -----------------------------------------------------------------------
   *  2. Basic functionality tests for each exported function
   * ------------------------------------------------------------------------ */
  describe('#messageToPem / #messageFromPem (round‑trip)', function () {
    let signedMsg, pem;

    before(function () {
      // create a minimal SignedData object (no signers → degenerate case)
      signedMsg = pkcs7.createSignedData();
      signedMsg.content = forge.util.createBuffer('hello world', 'utf8');
    });

    it('should convert a message to PEM', function () {
      pem = pkcs7.messageToPem(signedMsg);
      assert.ok(typeof pem === 'string' && pem.includes('PKCS7'));
    });

    it('should convert the PEM back to a message object', function () {
      const msg = pkcs7.messageFromPem(pem);
      // the round‑tripped message should be a SignedData instance
      assert.ok(msg && typeof msg === 'object' && 'type' in msg);
      // content should survive the round‑trip (degenerate case uses auto‑sign)
      assert.strictEqual(msg.content.getBytes(), 'hello world');
    });
  });

  describe('#messageFromPem – error handling', function () {
    it('should reject PEM with wrong header type', function () {
      const badPem = forge.pem.encode({
        type: 'CERTIFICATE',
        body: forge.util.createBuffer('dummy').getBytes()
      });
      assert.throws(() => pkcs7.messageFromPem(badPem), err => {
        assert.strictEqual(err.headerType, 'CERTIFICATE');
        return true;
      });
    });

    it('should reject encrypted PEM', function () {
      const encryptedPem = forge.pem.encode({
        type: 'PKCS7',
        body: forge.util.createBuffer('dummy').getBytes(),
        procType: {type: 'ENCRYPTED'}
      });
      assert.throws(() => pkcs7.messageFromPem(encryptedPem), /encrypted/);
    });
  });

  describe('#messageFromAsn1 – unsupported content type', function () {
    it('should throw when ContentInfo OID is unknown', function () {
      // Build a minimal ASN.1 ContentInfo with a bogus OID
      const bogusOid = '1.2.3.4.5.6';
      const asn1Obj = forge.asn1.create(
        forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
          forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
            forge.asn1.oidToDer(bogusOid).getBytes()),
          // empty [0] content
          forge.asn1.create(forge.asn1.Class.CONTEXT_SPECIFIC, 0, true, [])
        ]);
      assert.throws(() => pkcs7.messageFromAsn1(asn1Obj), /not \(yet\) supported/);
    });
  });

  describe('#createSignedData – basic object shape', function () {
    let sd;
    before(function () {
      sd = pkcs7.createSignedData();
    });

    it('should initialise a SignedData object with expected defaults', function () {
      assert.strictEqual(sd.type, forge.pki.oids.signedData);
      assert.strictEqual(sd.version, 1);
      assert.deepStrictEqual(sd.certificates, []);
      assert.deepStrictEqual(sd.signers, []);
    });
  });

  describe('#createEncryptedData – basic object shape', function () {
    let ed;
    before(function () {
      ed = pkcs7.createEncryptedData();
    });

    it('should initialise an EncryptedData object with expected defaults', function () {
      assert.strictEqual(ed.type, forge.pki.oids.encryptedData);
      assert.strictEqual(ed.version, 0);
      assert.ok(ed.encryptedContent);
      assert.strictEqual(ed.encryptedContent.algorithm,
        forge.pki.oids['aes256-CBC']);
    });
  });

  describe('#createEnvelopedData – basic object shape', function () {
    let ev;
    before(function () {
      ev = pkcs7.createEnvelopedData();
    });

    it('should initialise an EnvelopedData object with expected defaults', function () {
      assert.strictEqual(ev.type, forge.pki.oids.envelopedData);
      assert.strictEqual(ev.version, 0);
      assert.deepStrictEqual(ev.recipients, []);
    });
  });

  /** -----------------------------------------------------------------------
   *  3. Edge‑case & exception handling for SignedData helpers
   * ------------------------------------------------------------------------ */
  describe('SignedData – addSigner validation', function () {
    let sd;
    beforeEach(function () {
      sd = pkcs7.createSignedData();
    });

    it('should throw when no private key is supplied', function () {
      assert.throws(() => sd.addSigner({}), /no private key/);
    });

    it('should throw on unknown digest algorithm', function () {
      const keyPair = forge.pki.rsa.generateKeyPair({bits: 512});
      assert.throws(() => sd.addSigner({
        key: keyPair.privateKey,
        digestAlgorithm: '1.2.3.4.5.6' // bogus OID
      }), /unknown message digest algorithm/);
    });

    it('should throw when authenticatedAttributes miss required fields', function () {
      const keyPair = forge.pki.rsa.generateKeyPair({bits: 512});
      assert.throws(() => sd.addSigner({
        key: keyPair.privateKey,
        authenticatedAttributes: [{type: forge.pki.oids.contentType}]
      }), /Invalid signer\.authenticatedAttributes/);
    });
  });

  describe('SignedData – signing without content', function () {
    let sd;
    beforeEach(function () {
      sd = pkcs7.createSignedData();
      const kp = forge.pki.rsa.generateKeyPair({bits: 512});
      sd.addSigner({key: kp.privateKey}); // add a signer
    });

    it('should throw during sign when there is no content to sign', function () {
      // No `sd.content` set; sign() will attempt to digest missing content.
      assert.throws(() => sd.sign(), /no content to sign/);
    });

    it('should auto‑generate a ContentInfo when content is absent (degenerate case)', function () {
      // Remove signers so sign() takes the degenerate path
      sd.signers = [];
      sd.sign(); // should not throw
      assert.ok(sd.contentInfo, 'contentInfo should be created');
    });
  });

  /** -----------------------------------------------------------------------
   *  4. Indirect tests for internal helper functions
   * ------------------------------------------------------------------------ */
  describe('Internal helpers exercised via public API', function () {
    let keyPair, cert, enveloped, signed;

    before(function () {
      // generate a tiny RSA keypair and a self‑signed cert (used later)
      keyPair = forge.pki.rsa.generateKeyPair({bits: 512});
      const attrs = [{name: 'commonName', value: 'test'}];
      cert = forge.pki.createCertificate();
      cert.publicKey = keyPair.publicKey;
      cert.serialNumber = '01';
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.sign(keyPair.privateKey);
    });

    /** ---- _recipientToAsn1 / _recipientFromAsn1 ------------------------ */
    it('should round‑trip a recipient via EnvelopedData (tests _recipientToAsn1 & _recipientFromAsn1)', function () {
      // 1️⃣  create an EnvelopedData and add a recipient
      const ev = pkcs7.createEnvelopedData();
      ev.addRecipient(cert);
      // 2️⃣  encrypt some dummy content
      ev.content = forge.util.createBuffer('secret', 'utf8');
      ev.encrypt(); // uses _recipientsToAsn1 internally
      // 3️⃣  extract the ASN.1 of the whole message
      const asn1Msg = ev.toAsn1();
      // 4️⃣  locate the RecipientInfos SET (3rd element of EnvelopedData SEQUENCE)
      const recipientSet = asn1Msg.value[2].value[2].value[1]; // [2] EnvelopedData -> SET of recipients
      // 5️⃣  create a fresh EnvelopedData and feed the captured RecipientInfos
      const ev2 = pkcs7.createEnvelopedData();
      // the fromAsn1 method expects the whole EncryptedData content block,
      // so we give it the EnvelopedData SEQUENCE (value[2])
      ev2.fromAsn1(asn1Msg.value[2]); // triggers _recipientsFromAsn1
      // 6️⃣  the recipient list should be identical
      assert.strictEqual(ev2.recipients.length, 1);
      const r = ev2.recipients[0];
      assert.strictEqual(r.serialNumber, cert.serialNumber);
      assert.deepStrictEqual(r.issuer, cert.issuer.attributes);
    });

    /** ---- _signerToAsn1 / _signerFromAsn1 ---------------------------- */
    it('should round‑trip a signer via SignedData (tests _signerToAsn1 & _signerFromAsn1)', function () {
      const sd = pkcs7.createSignedData();
      sd.content = forge.util.createBuffer('payload', 'utf8');
      sd.addSigner({
        key: keyPair.privateKey,
        certificate: cert,
        digestAlgorithm: forge.pki.oids.sha1,
        authenticatedAttributes: [
          {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
          {type: forge.pki.oids.messageDigest}
        ]
      });
      sd.sign(); // creates SignerInfo ASN.1 via _signerToAsn1

      // Extract the SignedData ASN.1 block (the inner [0] of the outer ContentInfo)
      const outer = sd.toAsn1(); // ContentInfo
      const signedDataAsn1 = outer.value[1]; // [0] SignedData (context specific)
      // The signerInfos SET is the last element of the SignedData SEQUENCE
      const signerInfosSet = signedDataAsn1.value[0].value[3];
      // Create a new SignedData instance and feed the captured SignerInfo
      const sd2 = pkcs7.createSignedData();
      // The fromAsn1 method expects the SignedData content block itself
      sd2.fromAsn1(signerInfosSet.value[0]); // triggers _signerFromAsn1

      // Verify that the signer was parsed correctly
      assert.strictEqual(sd2.signers.length, 1);
      const signer = sd2.signers[0];
      assert.strictEqual(signer.digestAlgorithm, forge.pki.oids.sha1);
      // issuer & serialNumber should match the original cert
      assert.deepStrictEqual(signer.issuer, cert.issuer.attributes);
      assert.strictEqual(signer.serialNumber, cert.serialNumber);
    });

    /** ---- _attributeToAsn1 (via signing) ----------------------------- */
    it('should encode known attribute types correctly', function () {
      const sd = pkcs7.createSignedData();
      sd.content = forge.util.createBuffer('msg', 'utf8');
      sd.addSigner({
        key: keyPair.privateKey,
        certificate: cert,
        digestAlgorithm: forge.pki.oids.sha256,
        authenticatedAttributes: [
          {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
          {type: forge.pki.oids.messageDigest},
          {type: forge.pki.oids.signingTime, value: new Date('2020-01-02T03:04:05Z')}
        ]
      });
      sd.sign();

      // Find the authenticatedAttributes ASN.1 inside the signerInfo
      const outer = sd.toAsn1();
      const signedData = outer.value[1]; // [0] SignedData
      const signerInfoSet = signedData.value[0].value[3]; // SignerInfos SET
      const signerInfo = signerInfoSet.value[0]; // first SignerInfo
      // authenticatedAttributes are stored in the optional [0] container
      const authAttrsContainer = signerInfo.value.find(v =>
        v.type === forge.asn1.Class.CONTEXT_SPECIFIC && v.tagClass === 0);
      assert.ok(authAttrsContainer, 'authenticatedAttributes container missing');

      // The container holds a SET of Attribute SEQUENCEs
      const attrs = authAttrsContainer.value[0].value;
      const types = attrs.map(a => forge.asn1.derToOid(a.value[0].value));
      // Expect the three attribute OIDs we added
      assert.ok(types.includes(forge.pki.oids.contentType));
      assert.ok(types.includes(forge.pki.oids.messageDigest));
      assert.ok(types.includes(forge.pki.oids.signingTime));
    });

    /** ---- _encryptedContentToAsn1 (via EnvelopedData.encrypt) -------- */
    it('should produce a correct EncryptedContentInfo ASN.1 structure', function () {
      const ev = pkcs7.createEnvelopedData();
      ev.addRecipient(cert);
      ev.content = forge.util.createBuffer('top secret', 'utf8');
      ev.encrypt(); // triggers _encryptedContentToAsn1

      const asn1Msg = ev.toAsn1();
      // EncryptedContentInfo is the third element inside EnvelopedData SEQUENCE
      const encryptedContentInfo = asn1Msg.value[2].value[2].value[2];
      // Verify the three components: contentType OID, algorithm identifier, encrypted content
      assert.strictEqual(
        forge.asn1.derToOid(encryptedContentInfo.value[0].value),
        forge.pki.oids.data,
        'ContentType should be data');
      assert.strictEqual(
        forge.asn1.derToOid(encryptedContentInfo.value[1].value[0].value),
        forge.pki.oids['aes256-CBC'],
        'Algorithm OID should match the default AES‑256‑CBC');
      // Encrypted content must be an OCTET STRING
      assert.strictEqual(encryptedContentInfo.value[2].type, forge.asn1.Type.OCTETSTRING);
    });

    /** ---- _fromAsn1 & _decryptContent (via EncryptedData) ---------- */
    it('should decrypt EncryptedData after manual ASN.1 round‑trip', function () {
      // 1️⃣  Create EncryptedData and set encryptedContent manually
      const ed = pkcs7.createEncryptedData();
      // Simulate encrypted content: encrypt a small buffer with AES‑128‑CBC
      const symKey = forge.random.getBytesSync(16);
      const iv = forge.random.getBytesSync(16);
      const cipher = forge.aes.createEncryptionCipher(symKey);
      cipher.start(iv);
      const plaintext = forge.util.createBuffer('secret payload', 'utf8');
      cipher.update(plaintext);
      cipher.finish();
      const encrypted = cipher.output;

      // Populate the internal encryptedContent structure directly (bypassing encrypt())
      ed.encryptedContent = {
        algorithm: forge.pki.oids['aes128-CBC'],
        key: symKey,
        parameter: forge.util.createBuffer(iv),
        content: encrypted
      };

      // 2️⃣  Serialize to ASN.1 (using the same private helper that EncryptedData would use)
      const encContentAsn1 = _encryptedContentToAsn1(ed.encryptedContent);
      const encryptedDataSeq = forge.asn1.create(
        forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
          // version
          forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.INTEGER, false,
            forge.asn1.integerToDer(ed.version).getBytes()),
          // encryptedContentInfo (the helper output)
          ...encContentAsn1
        ]);

      // 3️⃣  Feed the ASN.1 back into a fresh EncryptedData instance (triggers _fromAsn1)
      const ed2 = pkcs7.createEncryptedData();
      ed2.fromAsn1(encryptedDataSeq); // runs _fromAsn1

      // 4️⃣  Decrypt – should succeed and yield original plaintext
      ed2.decrypt(symKey);
      assert.strictEqual(ed2.content.getBytes(), 'secret payload');
    });
  });
});
**
