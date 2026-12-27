/**
 * pkcs7.test.js
 *
 * Comprehensive Mocha test suite for the internal helpers of
 * `node-forge/lib/pkcs7`.  The tests exercise the private functions
 * indirectly through the public API that uses them.
 *
 * Run with:
 *   mocha pkcs7.test.js
 *
 * Only Node built‑ins and the `node-forge` package are used.
 */

'use strict';
const assert = require('assert');
const forge = require('node-forge');
const pkcs7 = require('node-forge/lib/pkcs7'); // exported p7 object

/** -----------------------------------------------------------------------
 * Helper: generate a tiny RSA keypair + self‑signed certificate.
 * Small keys keep the test fast while still providing valid structures.
 * ------------------------------------------------------------------------ */
function generateTestCert() {
  const keys = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{name: 'commonName', value: 'Test'}];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([{
    name: 'basicConstraints',
    cA: false
  }]);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  return {keys, cert};
}

/** -----------------------------------------------------------------------
 * 1. EnvelopedData – round‑trip (covers _recipientToAsn1,
 *    _recipientsToAsn1, _recipientFromAsn1, _recipientsFromAsn1,
 *    _encryptedContentToAsn1, _fromAsn1, _decryptContent)
 * ------------------------------------------------------------------------ */
describe('EnvelopedData round‑trip', function () {
  const {keys, cert} = generateTestCert();
  const plaintext = 'Hello PKCS#7 EnvelopedData!';

  it('should encrypt, serialize, deserialize and decrypt correctly', function () {
    // ---- create, add recipient and encrypt -----------------------------
    const env = pkcs7.createEnvelopedData();
    env.content = forge.util.createBuffer(plaintext, 'utf8');
    env.addRecipient(cert);
    env.encrypt(); // uses default AES‑256‑CBC

    // ---- serialize to ASN.1 and back ------------------------------------
    const asn1Obj = env.toAsn1();
    const der = forge.asn1.toDer(asn1Obj);
    const parsedAsn1 = forge.asn1.fromDer(der);
    const env2 = pkcs7.createEnvelopedData();
    env2.fromAsn1(parsedAsn1);

    // ---- locate the recipient that we added ---------------------------
    const recipient = env2.findRecipient(cert);
    assert(recipient, 'Recipient must be found after deserialization');

    // ---- decrypt using the private key ----------------------------------
    env2.decrypt(recipient, keys.privateKey);
    const recovered = env2.content.bytes();
    assert.strictEqual(recovered, plaintext);
  });

  it('should throw on unsupported symmetric cipher OID', function () {
    const env = pkcs7.createEnvelopedData();
    env.content = forge.util.createBuffer('dummy');
    env.addRecipient(cert);
    assert.throws(() => env.encrypt(null, '1.2.3.4'), /Unsupported symmetric cipher/);
  });
});

/** -----------------------------------------------------------------------
 * 2. SignedData – signing with authenticatedAttributes
 *    (covers _signerToAsn1, _signersToAsn1, _attributeToAsn1,
 *    _signerFromAsn1, _signersFromAsn1)
 * ------------------------------------------------------------------------ */
describe('SignedData with authenticatedAttributes', function () {
  const {keys, cert} = generateTestCert();
  const msgText = 'Signed PKCS#7 message';

  it('should sign, serialize and deserialize preserving signer info', function () {
    const signed = pkcs7.createSignedData();
    signed.content = forge.util.createBuffer(msgText, 'utf8');

    // Add a signer with explicit authenticatedAttributes (contentType + messageDigest)
    signed.addSigner({
      certificate: cert,
      key: keys.privateKey,
      digestAlgorithm: forge.pki.oids.sha256,
      authenticatedAttributes: [
        {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
        {type: forge.pki.oids.messageDigest} // value will be filled automatically
      ]
    });

    signed.sign();

    // Serialize and parse back
    const asn1Obj = signed.toAsn1();
    const der = forge.asn1.toDer(asn1Obj);
    const parsed = forge.asn1.fromDer(der);
    const signed2 = pkcs7.createSignedData();
    signed2.fromAsn1(parsed.value[1].value[0].value[2]); // dive into SignedData content

    // Verify that a signer was recovered with the same issuer & serial
    assert.strictEqual(signed2.signers.length, 1);
    const signer = signed2.signers[0];
    assert.deepStrictEqual(signer.issuer, cert.issuer.attributes);
    assert.strictEqual(signer.serialNumber, cert.serialNumber);
    // The authenticatedAttributes should have been parsed (even though the
    // implementation currently leaves them empty – we only check that no error occurs)
  });

  it('should reject signer with unknown digest algorithm', function () {
    const signed = pkcs7.createSignedData();
    signed.content = forge.util.createBuffer('x');
    assert.throws(() => signed.addSigner({
      certificate: cert,
      key: keys.privateKey,
      digestAlgorithm: '1.2.999.999' // not supported
    }), /unknown message digest algorithm/);
  });

  it('should reject signer with missing private key', function () {
    const signed = pkcs7.createSignedData();
    signed.content = forge.util.createBuffer('x');
    assert.throws(() => signed.addSigner({
      certificate: cert
      // key omitted
    }), /no private key specified/);
  });

  it('should reject authenticatedAttributes that lack required fields', function () {
    const signed = pkcs7.createSignedData();
    signed.content = forge.util.createBuffer('x');
    assert.throws(() => signed.addSigner({
      certificate: cert,
      key: keys.privateKey,
      authenticatedAttributes: [{type: forge.pki.oids.contentType, value: forge.pki.oids.data}]
    }), /must contain at least two attributes/);
  });
});

/** -----------------------------------------------------------------------
 * 3. EncryptedData – decryption path (covers _fromAsn1 & _decryptContent)
 * ------------------------------------------------------------------------ */
describe('EncryptedData decryption', function () {
  const {keys, cert} = generateTestCert();
  const secret = 'SuperSecretPayload';

  // Helper to build a minimal EncryptedData ASN.1 structure
  function buildEncryptedDataAsn1(algorithmOid, keyBytes, ivBytes, plaintext) {
    // encrypt the plaintext with the supplied key/iv
    const cipherFn = forge.aes.createEncryptionCipher;
    const cipher = cipherFn(forge.util.createBuffer(keyBytes));
    cipher.start(forge.util.createBuffer(ivBytes));
    cipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    // EncryptedContentInfo sequence
    const encInfo = [
      // contentType = data
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
        forge.asn1.oidToDer(forge.pki.oids.data).getBytes()),
      // ContentEncryptionAlgorithmIdentifier
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
          forge.asn1.oidToDer(algorithmOid).getBytes()),
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OCTETSTRING, false,
          ivBytes) // IV as OCTET STRING
      ]),
      // [0] EncryptedContent
      forge.asn1.create(forge.asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OCTETSTRING, false,
          encrypted)
      ])
    ];

    // EncryptedData ContentInfo wrapper
    const contentInfo = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
      // contentType = encryptedData
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
        forge.asn1.oidToDer(forge.pki.oids.encryptedData).getBytes()),
      // [0] EncryptedData
      forge.asn1.create(forge.asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
          // version
          forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.INTEGER, false,
            forge.asn1.integerToDer(0).getBytes()),
          // encryptedContentInfo
          ...encInfo
        ])
      ])
    ]);

    return contentInfo;
  }

  it('should decrypt encrypted data constructed via ASN.1', function () {
    const key = forge.random.getBytesSync(16); // AES‑128‑CBC key length
    const iv = forge.random.getBytesSync(16);
    const asn1Obj = buildEncryptedDataAsn1(forge.pki.oids['aes128-CBC'], key, iv, secret);

    // Create EncryptedData message and feed the ASN.1
    const encMsg = pkcs7.createEncryptedData();
    encMsg.fromAsn1(asn1Obj);

    // Provide the key and decrypt
    encMsg.decrypt(forge.util.createBuffer(key));
    const recovered = encMsg.content.bytes();
    assert.strictEqual(recovered, secret);
  });

  it('should throw when decrypting without a key', function () {
    const key = forge.random.getBytesSync(16);
    const iv = forge.random.getBytesSync(16);
    const asn1Obj = buildEncryptedDataAsn1(forge.pki.oids['aes128-CBC'], key, iv, secret);
    const encMsg = pkcs7.createEncryptedData();
    encMsg.fromAsn1(asn1Obj);
    assert.throws(() => encMsg.decrypt(), /Symmetric key not available/);
  });
});

/** -----------------------------------------------------------------------
 * 4. Attribute encoding edge cases (covers _attributeToAsn1)
 * ------------------------------------------------------------------------ */
describe('_attributeToAsn1', function () {
  it('should encode contentType attribute as OID', function () {
    const attr = {type: forge.pki.oids.contentType, value: forge.pki.oids.data};
    const asn1Attr = (function () {
      // _attributeToAsn1 is not exported; we reach it via a round‑trip:
      const signed = pkcs7.createSignedData();
      signed.content = forge.util.createBuffer('x');
      signed.addSigner({
        certificate: generateTestCert().cert,
        key: generateTestCert().keys.privateKey,
        authenticatedAttributes: [attr, {type: forge.pki.oids.messageDigest}]
      });
      signed.sign();
      // The first signer now has `authenticatedAttributesAsn1`
      return signed.signers[0].authenticatedAttributesAsn1.value[0];
    })();

    // Verify the structure: SEQUENCE { OID, SET{ OID } }
    assert.strictEqual(asn1Attr.type, forge.asn1.Type.SEQUENCE);
    const oidNode = asn1Attr.value[0];
    const setNode = asn1Attr.value[1];
    assert.strictEqual(oidNode.type, forge.asn1.Type.OID);
    assert.strictEqual(setNode.type, forge.asn1.Type.SET);
    const innerOid = setNode.value[0];
    assert.strictEqual(innerOid.type, forge.asn1.Type.OID);
    assert.strictEqual(forge.asn1.derToOid(oidNode.value), forge.pki.oids.contentType);
    assert.strictEqual(forge.asn1.derToOid(innerOid.value), forge.pki.oids.data);
  });

  it('should encode signingTime attribute with correct time format', function () {
    const now = new Date('2022-03-15T12:34:56Z'); // within 1950‑2049 => UTCTime
    const attr = {type: forge.pki.oids.signingTime, value: now};

    const signed = pkcs7.createSignedData();
    signed.content = forge.util.createBuffer('x');
    signed.addSigner({
      certificate: generateTestCert().cert,
      key: generateTestCert().keys.privateKey,
      authenticatedAttributes: [attr, {type: forge.pki.oids.contentType, value: forge.pki.oids.data}]
    });
    signed.sign();

    const asn1Attr = signed.signers[0].authenticatedAttributesAsn1.value.find(a => a.value[0].type === forge.asn1.Type.OID && forge.asn1.derToOid(a.value[0].value) === forge.pki.oids.signingTime);
    assert(asn1Attr, 'signingTime attribute present');
    const timeNode = asn1Attr.value[1].value[0];
    assert.strictEqual(timeNode.type, forge.asn1.Type.UTCTIME);
    assert.strictEqual(timeNode.value, forge.asn1.dateToUtcTime(now));
  });
});

/** -----------------------------------------------------------------------
 * 5. Error handling in internal validators (covers _fromAsn1)
 * ------------------------------------------------------------------------ */
describe('_fromAsn1 error paths (indirect)', function () {
  it('should reject a ContentInfo with unsupported content type', function () {
    // Build a ContentInfo that claims to contain "signedData" but actually wraps "data"
    const badContentInfo = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, [
      // ContentType = signedData (unsupported at this level for _fromAsn1)
      forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.OID, false,
        forge.asn1.oidToDer(forge.pki.oids.signedData).getBytes()),
      // [0] empty (no encrypted/content)
      forge.asn1.create(forge.asn1.Class.CONTEXT_SPECIFIC, 0, true, [])
    ]);

    const encData = pkcs7.createEncryptedData();
    assert.throws(() => encData.fromAsn1(badContentInfo), /Unsupported PKCS#7 message/);
  });
});
