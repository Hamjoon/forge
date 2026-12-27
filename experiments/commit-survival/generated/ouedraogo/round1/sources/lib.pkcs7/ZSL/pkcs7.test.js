/**
 * pkcs7.test.js
 *
 * Comprehensive Mocha test suite for the internal functions of
 * `node-forge/lib/pkcs7`.  The tests exercise the private helpers
 * indirectly through the public API (e.g. `createEnvelopedData`,
 * `createSignedData`, etc.) and also cover error handling.
 *
 * Run with:
 *   mocha pkcs7.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs7 = require('node-forge/lib/pkcs7');
const asn1 = forge.asn1;
const pki = forge.pki;
const util = forge.util;

// ---------------------------------------------------------------------
// Helper: create a minimal self‑signed certificate + key pair
// ---------------------------------------------------------------------
function generateTestCertificate() {
  const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  const cert = pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.privateKey = keys.privateKey; // not used by forge but handy
  cert.serialNumber = '01';
  const now = new Date();
  cert.validity.notBefore = now;
  cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const attrs = [{name: 'commonName', value: 'Test'}];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  return {cert, keys};
}

// ---------------------------------------------------------------------
// Test Suite
// ---------------------------------------------------------------------
describe('node-forge pkcs7 internal helpers (indirect testing)', function () {
  const {cert, keys} = generateTestCertificate();

  // ---------------------------------------------------------------
  // 1.  PEM conversion error handling (covers messageFromPem)
  // ---------------------------------------------------------------
  it('messageFromPem should reject non‑PKCS7 PEM and expose headerType', function () {
    const fakePem = forge.pem.encode({
      type: 'CERTIFICATE',
      body: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAr...'
    });
    assert.throws(() => pkcs7.messageFromPem(fakePem), err => {
      assert(err instanceof Error);
      assert.strictEqual(err.headerType, 'CERTIFICATE');
      return true;
    });
  });

  // ---------------------------------------------------------------
  // 2.  EnvelopedData round‑trip (covers _recipientToAsn1,
  //     _recipientFromAsn1, _recipientsToAsn1, _recipientsFromAsn1,
  //     _encryptedContentToAsn1, _fromAsn1, _decryptContent)
  // ---------------------------------------------------------------
  it('should correctly round‑trip EnvelopedData with a recipient', function () {
    // ----- create EnvelopedData, add a recipient and encrypt -----
    const env = pkcs7.createEnvelopedData();
    env.content = util.createBuffer('Hello Enveloped World');
    env.addRecipient(cert);
    env.encrypt(); // generates symmetric key, encrypts content, encrypts key for recipient

    // ----- serialize to ASN.1 and parse back -----
    const asn1Obj = env.toAsn1();
    const parsed = pkcs7.messageFromAsn1(asn1Obj);

    // ----- verify top level type -----
    assert.strictEqual(parsed.type, pki.oids.envelopedData);

    // ----- verify recipient data matches original certificate -----
    assert.strictEqual(parsed.recipients.length, 1);
    const rec = parsed.recipients[0];

    // issuer comparison (array of {type,value})
    const origIssuer = cert.issuer.attributes;
    assert.deepStrictEqual(rec.issuer, origIssuer);

    // serial number (hex string, case‑insensitive)
    assert.strictEqual(
      rec.serialNumber.toLowerCase(),
      cert.serialNumber.toLowerCase()
    );

    // algorithm should be RSA encryption (as used by addRecipient)
    assert.strictEqual(rec.encryptedContent.algorithm, pki.oids.rsaEncryption);
  });

  // ---------------------------------------------------------------
  // 3.  SignedData round‑trip with signer and attributes
  // ---------------------------------------------------------------
  it('should correctly sign, serialize and deserialize SignedData', function () {
    const signed = pkcs7.createSignedData();
    signed.content = 'Signed message payload';
    signed.addCertificate(cert);
    signed.addSigner({
      certificate: cert,
      key: keys.privateKey,
      digestAlgorithm: pki.oids.sha256,
      authenticatedAttributes: [
        // contentType attribute (mandatory)
        {type: pki.oids.contentType, value: pki.oids.data},
        // messageDigest attribute (value will be filled in automatically)
        {type: pki.oids.messageDigest}
        // signingTime is optional – we omit it to test auto‑generation later
      ]
    });

    // Perform signing (creates digestAlgorithmIdentifiers, signerInfos, etc.)
    signed.sign();

    // Ensure a signature was generated
    assert.ok(signed.signerInfos.length > 0);
    const signerInfoAsn1 = signed.signerInfos[0];
    // The signature field should be an OCTET STRING containing data
    const signatureOctet = signerInfoAsn1.value.find(v => v.type === asn1.Type.OCTETSTRING);
    assert.ok(signatureOctet, 'Signature OCTET STRING present');

    // Serialize to ASN.1 and parse back
    const asn1Signed = signed.toAsn1();
    const parsedSigned = pkcs7.messageFromAsn1(asn1Signed);

    // Verify type and certificate count
    assert.strictEqual(parsedSigned.type, pki.oids.signedData);
    assert.strictEqual(parsedSigned.certificates.length, 1);
    // Verify signer count
    assert.strictEqual(parsedSigned.signerInfos.length, 1);

    const parsedSigner = parsedSigned.signerInfos[0];
    // Digest algorithm OID should match what we set
    assert.strictEqual(parsedSigner.digestAlgorithm, pki.oids.sha256);
    // The signer should have authenticatedAttributes (contentType & messageDigest)
    assert.ok(Array.isArray(parsedSigner.authenticatedAttributes));
    // At least two attributes must be present
    assert.ok(parsedSigner.authenticatedAttributes.length >= 2);
    // Verify that a signingTime attribute was auto‑added (type OID 1.2.840.113549.1.9.5)
    const signingTimeOid = pki.oids.signingTime;
    const hasSigningTime = parsedSigner.authenticatedAttributes.some(
      attr => attr.type === signingTimeOid
    );
    assert.ok(hasSigningTime, 'signingTime attribute auto‑added');
  });

  // ---------------------------------------------------------------
  // 4.  EncryptedData decryption (covers _fromAsn1 and _decryptContent)
  // ---------------------------------------------------------------
  it('should decrypt EncryptedData when key is supplied', function () {
    // Plaintext to encrypt
    const plaintext = 'Secret Message';
    const plainBuf = util.createBuffer(plaintext, 'utf8');

    // Generate symmetric key & IV for AES‑256‑CBC
    const key = util.createBuffer(forge.random.getBytesSync(32));
    const iv = util.createBuffer(forge.random.getBytesSync(16));

    // Encrypt using Forge AES cipher
    const cipher = forge.aes.createEncryptionCipher(key);
    cipher.start(iv);
    cipher.update(plainBuf);
    assert.ok(cipher.finish(), 'AES encryption should succeed');
    const encryptedContent = cipher.output; // ByteBuffer

    // Build an EncryptedData object manually (bypassing the missing toAsn1)
    const encData = pkcs7.createEncryptedData();
    // Populate the internal encryptedContent structure as expected by _fromAsn1/_decryptContent
    encData.encryptedContent = {
      algorithm: pki.oids['aes256-CBC'],
      parameter: iv,
      content: encryptedContent,
      key: key // make the key available for decryption
    };

    // Decrypt using the public `decrypt` method (which calls _decryptContent)
    encData.decrypt(); // no argument needed because key already set

    // The decrypted content should match the original plaintext
    const decrypted = encData.content.getBytes();
    assert.strictEqual(decrypted, plaintext);
  });

  // ---------------------------------------------------------------
  // 5.  Attribute encoding edge cases (UTCTime vs GeneralizedTime)
  // ---------------------------------------------------------------
  it('should encode signingTime as UTCTime for dates before 2050', function () {
    const signed = pkcs7.createSignedData();
    signed.content = 'Time test';
    signed.addCertificate(cert);
    // Provide signingTime without a value – the library will fill it with the current date
    const signingTimeAttr = {type: pki.oids.signingTime};
    signed.addSigner({
      certificate: cert,
      key: keys.privateKey,
      digestAlgorithm: pki.oids.sha1,
      authenticatedAttributes: [
        {type: pki.oids.contentType, value: pki.oids.data},
        {type: pki.oids.messageDigest},
        signingTimeAttr
      ]
    });
    signed.sign();

    // Extract the ASN.1 representation of the authenticated attributes
    const signer = signed.signerInfos[0];
    const attrsSet = signer.authenticatedAttributesAsn1; // SET OF attributes
    // Find the signingTime attribute
    const signingTimeAsn1 = attrsSet.value.find(
      a => a.value[0].value === asn1.oidToDer(pki.oids.signingTime).getBytes()
    );
    assert.ok(signingTimeAsn1, 'signingTime attribute present in ASN.1');

    // Its value should be a UTCTIME (type 23) because the date is now (<2050)
    const timeValue = signingTimeAsn1.value[1].value[0]; // the inner value
    assert.strictEqual(timeValue.type, asn1.Type.UTCTIME);
  });

  // ---------------------------------------------------------------
  // 6.  Ensure _encryptedContentToAsn1 produces expected structure
  // ---------------------------------------------------------------
  it('encryptedContentToAsn1 should produce correct ASN.1 sequence', function () {
    // Build a minimal encryptedContent object
    const key = util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const iv = util.createBuffer('aabbccddeeff00112233445566778899', 'hex');
    const cipher = forge.aes.createEncryptionCipher(key);
    cipher.start(iv);
    cipher.update(util.createBuffer('payload'));
    cipher.finish();
    const ec = {
      algorithm: pki.oids['aes128-CBC'],
      parameter: iv,
      content: cipher.output
    };

    // Call the internal helper via an EnvelopedData round‑trip
    const env = pkcs7.createEnvelopedData();
    env.encryptedContent = ec; // replace the default
    // The toAsn1 method will invoke _encryptedContentToAsn1
    const asn1Obj = env.toAsn1();

    // Verify the structure: ContentInfo -> [0] EnvelopedData -> ... -> EncryptedContentInfo
    // Locate the EncryptedContentInfo sequence (third element inside EnvelopedData)
    const envelopedDataSeq = asn1Obj.value[1].value[0].value[2]; // SEQUENCE
    // encryptedContentInfo is a SEQUENCE of three elements
    const [contentType, algId, encryptedContent] = envelopedDataSeq.value;

    // ContentType OID must be data
    assert.strictEqual(
      asn1.derToOid(contentType.value),
      pki.oids.data,
      'ContentType should be data'
    );
    // Algorithm OID must match aes128-CBC
    assert.strictEqual(
      asn1.derToOid(algId.value[0].value),
      pki.oids['aes128-CBC'],
      'Algorithm OID should be aes128-CBC'
    );
    // EncryptedContent should be a context‑specific [0] wrapper containing OCTETSTRING
    assert.strictEqual(encryptedContent.type, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(encryptedContent.tag, 0);
    assert.strictEqual(
      encryptedContent.value[0].type,
      asn1.Type.OCTETSTRING,
      'Encrypted content should be OCTET STRING'
    );
  });
});
