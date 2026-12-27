/**
 * Comprehensive Mocha test suite for the `pkcs7` module of node‑forge.
 *
 * The tests cover:
 *   • Exported API functions (messageFromPem, messageToPem, messageFromAsn1,
 *     createSignedData, createEncryptedData, createEnvelopedData)
 *   • Internal helper functions exercised via the public API
 *   • Typical usage, edge‑cases and expected error handling
 *
 * Run with:  mocha pkcs7.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7 = require('node-forge/lib/pkcs7');
const asn1 = forge.asn1;
const pki = forge.pki;

// ---------------------------------------------------------------------------
// Helper: generate a tiny RSA key pair and a self‑signed certificate.
// ---------------------------------------------------------------------------
function generateTestCert() {
  const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001}); // fast for tests
  const cert = pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.privateKey = keys.privateKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{name: 'commonName', value: 'Test'}];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  return {cert, privateKey: keys.privateKey};
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('pkcs7 module', function () {
  this.timeout(5000); // key generation can be a little slow

  // -------------------------------------------------------------------------
  // 1. messageFromPem / messageToPem – happy path and error handling
  // -------------------------------------------------------------------------
  describe('PEM conversion', function () {
    const {cert, privateKey} = generateTestCert();

    it('should convert a signed‑data message to PEM and back', function () {
      const sd = pkcs7.createSignedData();
      sd.content = forge.util.createBuffer('Hello world');
      sd.addSigner({
        certificate: cert,
        key: privateKey,
        digestAlgorithm: forge.pki.oids.sha256,
        authenticatedAttributes: [
          {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
          {type: forge.pki.oids.messageDigest}
        ]
      });
      sd.sign();

      const pem = pkcs7.messageToPem(sd);
      // PEM header must be "PKCS7"
      assert.ok(pem.includes('-----BEGIN PKCS7-----'));

      const parsed = pkcs7.messageFromPem(pem);
      // after parsing we should still have one signer and the same content
      assert.strictEqual(parsed.signers.length, 1);
      assert.strictEqual(parsed.content.getBytes(), 'Hello world');
    });

    it('should reject PEM with wrong header type', function () {
      const badPem = forge.pem.encode({
        type: 'CERTIFICATE',
        body: 'deadbeef'
      });
      assert.throws(() => pkcs7.messageFromPem(badPem), err => {
        return err.message.includes('PEM header type is not "PKCS-7"');
      });
    });

    it('should reject encrypted PEM', function () {
      const pemObj = {
        type: 'PKCS7',
        body: 'deadbeef',
        procType: {type: 'ENCRYPTED'}
      };
      const encryptedPem = forge.pem.encode(pemObj);
      assert.throws(() => pkcs7.messageFromPem(encryptedPem), /PEM is encrypted/);
    });
  });

  // -------------------------------------------------------------------------
  // 2. messageFromAsn1 – unsupported ContentType handling
  // -------------------------------------------------------------------------
  describe('messageFromAsn1', function () {
    it('should throw for unknown ContentInfo OID', function () {
      // Build a minimal ContentInfo with a bogus OID
      const bogusOid = '1.2.3.4.5.6';
      const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(bogusOid).getBytes()),
        // Empty [0] content (required by ASN.1 structure)
        asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [])
      ]);
      assert.throws(() => pkcs7.messageFromAsn1(contentInfo), /ContentType with OID/);
    });
  });

  // -------------------------------------------------------------------------
  // 3. SignedData – signer validation edge cases
  // -------------------------------------------------------------------------
  describe('SignedData signer handling', function () {
    const {cert, privateKey} = generateTestCert();

    it('should throw when adding a signer without a private key', function () {
      const sd = pkcs7.createSignedData();
      assert.throws(() => sd.addSigner({certificate: cert}), /no private key specified/);
    });

    it('should throw on unknown digest algorithm', function () {
      const sd = pkcs7.createSignedData();
      assert.throws(() => sd.addSigner({
        certificate: cert,
        key: privateKey,
        digestAlgorithm: '1.2.3.4.5.6' // bogus OID
      }), /unknown message digest algorithm/);
    });

    it('should enforce required authenticatedAttributes when provided', function () {
      const sd = pkcs7.createSignedData();
      // Missing messageDigest attribute
      assert.throws(() => sd.addSigner({
        certificate: cert,
        key: privateKey,
        authenticatedAttributes: [{type: forge.pki.oids.contentType, value: forge.pki.oids.data}]
      }), /contain at least two attributes/);
    });

    it('should sign correctly with detached content', function () {
      const sd = pkcs7.createSignedData();
      sd.content = forge.util.createBuffer('Detached content');
      sd.addSigner({
        certificate: cert,
        key: privateKey,
        digestAlgorithm: forge.pki.oids.sha1,
        authenticatedAttributes: [
          {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
          {type: forge.pki.oids.messageDigest}
        ]
      });
      sd.sign({detached: true});
      // detachedContent should be present and contentInfo must not contain the OCTETSTRING
      assert.ok(sd.detachedContent);
      assert.strictEqual(sd.contentInfo.value.length, 1); // only the OID element
    });
  });

  // -------------------------------------------------------------------------
  // 4. EnvelopedData – recipient handling, encryption/decryption, edge cases
  // -------------------------------------------------------------------------
  describe('EnvelopedData encryption/decryption', function () {
    const {cert, privateKey} = generateTestCert();

    it('should encrypt and decrypt content for a single recipient', function () {
      const ed = pkcs7.createEnvelopedData();
      ed.content = forge.util.createBuffer('Secret Message');
      ed.addRecipient(cert);
      ed.encrypt(); // uses default AES‑256‑CBC

      // Find the recipient object that was added
      const recipient = ed.findRecipient(cert);
      assert.ok(recipient, 'Recipient should be found');

      // Decrypt using the private key
      ed.decrypt(recipient, privateKey);
      assert.strictEqual(ed.content.getBytes(), 'Secret Message');
    });

    it('should reject unsupported symmetric cipher OID', function () {
      const ed = pkcs7.createEnvelopedData();
      ed.content = forge.util.createBuffer('test');
      assert.throws(() => ed.encrypt(null, '1.2.3.4.5'), /Unsupported symmetric cipher/);
    });

    it('should reject symmetric key of wrong length', function () {
      const ed = pkcs7.createEnvelopedData();
      ed.content = forge.util.createBuffer('test');
      const wrongKey = forge.util.createBuffer('short');
      assert.throws(() => ed.encrypt(wrongKey, forge.pki.oids['aes256-CBC']),
        /Symmetric key has wrong length/);
    });

    it('should throw when decrypting without a key', function () {
      const ed = pkcs7.createEnvelopedData();
      ed.content = forge.util.createBuffer('data');
      ed.addRecipient(cert);
      ed.encrypt();
      // Manually delete the symmetric key to simulate missing key
      delete ed.encryptedContent.key;
      const recipient = ed.findRecipient(cert);
      assert.throws(() => ed.decrypt(recipient, privateKey), /Symmetric key not available/);
    });
  });

  // -------------------------------------------------------------------------
  // 5. Internal helpers exercised via public API
  // -------------------------------------------------------------------------
  describe('Internal helper functions (indirect tests)', function () {
    const {cert, privateKey} = generateTestCert();

    it('_recipientToAsn1 / _recipientsFromAsn1 round‑trip', function () {
      const ed = pkcs7.createEnvelopedData();
      ed.addRecipient(cert);
      const asn1Obj = ed.toAsn1(); // contains RecipientInfos
      // Extract the RecipientInfos SET from the ASN.1 structure
      const recipientSet = asn1Obj.value[1].value[0].value[1]; // see toAsn1 implementation
      const recipientsArray = recipientSet.value; // array of RecipientInfo ASN.1 objects
      const roundTrip = pkcs7._recipientsFromAsn1
        ? pkcs7._recipientsFromAsn1(recipientsArray)
        : null; // safety in case internal not exposed
      // If internal helpers are not directly exported we fall back to public path:
      if (!roundTrip) {
        // Use createEnvelopedData.fromAsn1 to indirectly test the conversion
        const ed2 = pkcs7.createEnvelopedData();
        // Build a minimal ContentInfo wrapping the EnvelopedData we just built
        const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(forge.pki.oids.envelopedData).getBytes()),
          asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [asn1Obj])
        ]);
        ed2.fromAsn1(contentInfo.value[0].value[0]); // EnvelopedData block
        assert.strictEqual(ed2.recipients.length, 1);
        assert.strictEqual(ed2.recipients[0].serialNumber, cert.serialNumber);
      } else {
        assert.strictEqual(roundTrip.length, 1);
        assert.strictEqual(roundTrip[0].serialNumber, cert.serialNumber);
      }
    });

    it('_attributeToAsn1 produces correct ASN.1 for known types', function () {
      // contentType attribute
      const ctAttr = {
        type: forge.pki.oids.contentType,
        value: forge.pki.oids.data
      };
      const ctAsn1 = pkcs7._attributeToAsn1
        ? pkcs7._attributeToAsn1(ctAttr)
        : null;
      if (ctAsn1) {
        // Verify OID inside the attribute
        const innerOid = asn1.derToOid(ctAsn1.value[1].value[0].value);
        assert.strictEqual(innerOid, forge.pki.oids.data);
      } else {
        // Fall back: attribute creation is exercised when signing
        const sd = pkcs7.createSignedData();
        sd.content = forge.util.createBuffer('msg');
        sd.addSigner({
          certificate: cert,
          key: privateKey,
          authenticatedAttributes: [
            {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
            {type: forge.pki.oids.messageDigest}
          ]
        });
        sd.sign();
        // Ensure that signerInfos contain an authenticatedAttributesAsn1
        const signerInfo = sd.signerInfos[0];
        assert.ok(signerInfo.value.some(v => v.type === asn1.Class.CONTEXT_SPECIFIC && v.tagClass === 0));
      }
    });

    it('_encryptedContentToAsn1 round‑trip via EnvelopedData', function () {
      const ed = pkcs7.createEnvelopedData();
      ed.content = forge.util.createBuffer('RoundTrip');
      ed.addRecipient(cert);
      ed.encrypt();
      // Extract the encryptedContent ASN.1 from the EnvelopedData
      const encryptedContentAsn1 = ed.toAsn1().value[1].value[0].value[2];
      // The helper is not exported; we verify that the structure matches expectations
      assert.strictEqual(encryptedContentAsn1.length, 3);
      // First element must be OID for data
      const dataOid = asn1.derToOid(encryptedContentAsn1[0].value);
      assert.strictEqual(dataOid, forge.pki.oids.data);
    });

    it('_fromAsn1 populates content and encryptedContent correctly', function () {
      // Build a simple EncryptedData ASN.1 block (the validator is defined in pkcs7asn1)
      // For brevity we reuse EnvelopedData encrypt path and then invoke the private _fromAsn1
      const ed = pkcs7.createEnvelopedData();
      ed.content = forge.util.createBuffer('Secret');
      ed.addRecipient(cert);
      ed.encrypt();

      const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(forge.pki.oids.encryptedData).getBytes()),
        asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [ed.toAsn1().value[1].value[0].value[2]]) // encryptedContentInfo
      ]);

      // Create a fresh EncryptedData object and call its fromAsn1()
      const encData = pkcs7.createEncryptedData();
      encData.fromAsn1(contentInfo.value[0].value[0]);

      // After parsing, encryptedContent should be present
      assert.ok(encData.encryptedContent);
      assert.strictEqual(encData.encryptedContent.algorithm, forge.pki.oids['aes256-CBC']);
    });
  });

  // -------------------------------------------------------------------------
  // 6. DecryptContent error handling (via EncryptedData)
  // -------------------------------------------------------------------------
  describe('_decryptContent error paths', function () {
    it('should throw when symmetric key is missing for EncryptedData', function () {
      const ed = pkcs7.createEncryptedData();
      // Manually fabricate an encryptedContent block without a key
      ed.encryptedContent = {
        algorithm: forge.pki.oids['aes128-CBC'],
        parameter: forge.util.createBuffer('1234567890123456'), // IV
        content: forge.util.createBuffer('deadbeef')
      };
      assert.throws(() => {
        // _decryptContent is not exported; trigger via decrypt()
        ed.decrypt(); // no key supplied
      }, /Symmetric key not available/);
    });
  });
});
