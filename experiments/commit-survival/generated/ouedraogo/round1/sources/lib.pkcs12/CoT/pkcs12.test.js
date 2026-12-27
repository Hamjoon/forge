/**
 * Mocha test suite for the `node-forge/lib/pkcs12` module.
 *
 * The tests cover all exported functions, verify normal operation,
 * and exercise edge‑cases and error handling paths that force the
 * internal helpers (`_getBagsByAttribute`, `_decodePkcs7Data`,
 * `_decodeAuthenticatedSafe`, `_decryptSafeContents`,
 * `_decodeSafeContents`, `_decodeBagAttributes`) to be executed.
 *
 * The module is imported as:
 *   const pkcs12 = require('node-forge/lib/pkcs12');
 *
 * Node built‑in `assert` is used for assertions.
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs12 = require('node-forge/lib/pkcs12');
const asn1 = forge.asn1;
const pki = forge.pki;
const util = forge.util;

describe('pkcs12 module export verification', function () {
  it('should export the expected functions with correct signatures', function () {
    // exported API
    const expected = {
      pkcs12FromAsn1: 'function',
      toPkcs12Asn1:   'function',
      generateKey:    'function' // alias to forge.pbe.generatePkcs12Key
    };

    for (const [name, type] of Object.entries(expected)) {
      assert.strictEqual(typeof pkcs12[name], type,
        `Exported member ${name} should be a ${type}`);
    }
  });
});

/* ----------------------------------------------------------------------
 * Helper utilities used by many tests
 * ---------------------------------------------------------------------- */
function createSelfSignedCert(keypair, cn = 'test.example.com') {
  const cert = pki.createCertificate();
  cert.publicKey = keypair.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{ name: 'commonName', value: cn }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keypair.privateKey, forge.md.sha256.create());
  return cert;
}

/**
 * Serialises a PKCS#12 ASN.1 object to DER (binary string).
 */
function asn1ToDer(asn1Obj) {
  return asn1.toDer(asn1Obj).getBytes();
}

/**
 * Deserialises a DER‑encoded PKCS#12 structure back to an ASN.1 object.
 */
function derToAsn1(der) {
  return asn1.fromDer(der);
}

/* ----------------------------------------------------------------------
 * Basic round‑trip tests (toPkcs12Asn1 → pkcs12FromAsn1)
 * ---------------------------------------------------------------------- */
describe('Basic PKCS#12 creation & parsing', function () {
  let keypair, cert;

  before(function () {
    // generate a small RSA keypair for the tests (2048 bits is fine)
    keypair = pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});
    cert = createSelfSignedCert(keypair);
  });

  it('should create a PFX without password and read it back', function () {
    // create ASN.1 PFX (no password, default options)
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keypair.privateKey, cert, null);
    const der = asn1ToDer(pfxAsn1);

    // parse the DER back into a PFX object
    const pfxObj = pkcs12.pkcs12FromAsn1(derToAsn1(der), true, null);

    // there should be exactly one SafeContents entry (the certificate)
    assert.strictEqual(pfxObj.safeContents.length, 1);
    const bags = pfxObj.getBags({bagType: pki.oids.certBag});
    assert.ok(Array.isArray(bags[pki.oids.certBag]), 'certBag array expected');
    assert.strictEqual(bags[pki.oids.certBag].length, 1);
    const bag = bags[pki.oids.certBag][0];
    assert.ok(bag.cert, 'certificate should be decoded');
    // compare subject common name to ensure we got the same cert
    const subject = bag.cert.subject.getField('CN').value;
    assert.strictEqual(subject, 'test.example.com');
  });

  it('should create a PFX with a friendlyName and retrieve it via getBags', function () {
    const options = {friendlyName: 'myKey'};
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keypair.privateKey, cert, null, options);
    const der = asn1ToDer(pfxAsn1);
    const pfxObj = pkcs12.pkcs12FromAsn1(derToAsn1(der), true, null);

    const bags = pfxObj.getBags({friendlyName: 'myKey'});
    assert.ok(bags.friendlyName);
    assert.strictEqual(bags.friendlyName.length, 1);
    const bag = bags.friendlyName[0];
    // the bag should be the keyBag (since friendlyName is attached to both key and cert)
    assert.ok(bag.type === pki.oids.keyBag || bag.type === pki.oids.pkcs8ShroudedKeyBag);
  });
});

/* ----------------------------------------------------------------------
 * MAC handling tests (password protected PKCS#12)
 * ---------------------------------------------------------------------- */
describe('Password protected PKCS#12 (MAC verification)', function () {
  let keypair, cert, password = 's3cr3t';

  before(function () {
    keypair = pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});
    cert = createSelfSignedCert(keypair);
  });

  it('should create a MAC‑protected PFX and successfully verify with correct password', function () {
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keypair.privateKey, cert, password);
    const der = asn1ToDer(pfxAsn1);
    const pfxObj = pkcs12.pkcs12FromAsn1(derToAsn1(der), true, password);

    // Verify that a key bag is present
    const keyBags = pfxObj.getBags({bagType: pki.oids.keyBag});
    assert.ok(Array.isArray(keyBags[pki.oids.keyBag]), 'keyBag array expected');
    assert.strictEqual(keyBags[pki.oids.keyBag].length, 1);
  });

  it('should reject a MAC‑protected PFX when an incorrect password is supplied', function () {
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keypair.privateKey, cert, password);
    const der = asn1ToDer(pfxAsn1);
    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(derToAsn1(der), true, 'wrongPassword');
    }, /PKCS#12 MAC could not be verified/);
  });
});

/* ----------------------------------------------------------------------
 * Edge‑case & error handling tests – these force the internal helpers
 * to run and hit their exceptional branches.
 * ---------------------------------------------------------------------- */
describe('Error handling & edge cases', function () {

  it('should throw when the supplied ASN.1 object is not a PFX structure', function () {
    const notPfx = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '01');
    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(notPfx, true);
    }, /Cannot read PKCS#12 PFX/);
  });

  it('should reject a PFX with a version other than 3', function () {
    // Build a minimal PFX ASN.1 manually and then replace version = 2
    const emptySafe = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // contentType = data
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(pki.oids.data).getBytes()),
      // content = OCTET STRING (empty)
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          asn1.toDer(emptySafe).getBytes())
      ])
    ]);
    const pfx = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // version = 2 (invalid)
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
        asn1.integerToDer(2).getBytes()),
      contentInfo,
      null // no macData
    ]);
    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(pfx, true);
    }, /PKCS#12 PFX of version other than 3 not supported/);
  });

  it('should reject a PFX whose authSafe contentType is not data (unsupported)', function () {
    // Build a PFX where contentType is set to an unknown OID
    const emptySafe = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const unknownOid = '1.2.3.4.5.6'; // definitely not data
    const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(unknownOid).getBytes()),
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          asn1.toDer(emptySafe).getBytes())
      ])
    ]);
    const pfx = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
        asn1.integerToDer(3).getBytes()),
      contentInfo,
      null
    ]);
    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(pfx, true);
    }, /Only PKCS#12 PFX in password integrity mode supported/);
  });

  it('should correctly handle a constructed OCTET STRING (chunked data) via _decodePkcs7Data', function () {
    // Create a constructed OCTET STRING consisting of two chunks "AB" and "CD"
    const chunk1 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'AB');
    const chunk2 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'CD');
    const constructedOctet = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, true, [chunk1, chunk2]);
    // The constructed object is used as the SafeContents data inside a PFX.
    // Build a minimal PFX that contains this constructed OCTET STRING.
    const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(pki.oids.data).getBytes()),
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        // the constructed OCTET STRING is the payload
        constructedOctet
      ])
    ]);
    const pfx = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
        asn1.integerToDer(3).getBytes()),
      contentInfo,
      null
    ]);

    // Parsing should succeed and the internal _decodePkcs7Data will flatten the chunks.
    const pfxObj = pkcs12.pkcs12FromAsn1(pfx, true);
    // Since there are no SafeBags, safeContents will be an empty array.
    assert.strictEqual(pfxObj.safeContents.length, 1);
    // The decoded data (empty SafeContents) should be an empty SEQUENCE (0x30 0x00)
    const raw = pfxObj.safeContents[0].safeBags;
    assert.deepStrictEqual(raw, []); // no bags
  });

  it('should ignore unknown bag attributes (testing _decodeBagAttributes)', function () {
    // Build a CertBag with an attribute that is not in pki.oids (e.g., OID 1.2.3.4)
    const cert = createSelfSignedCert(pki.rsa.generateKeyPair({bits: 512, e: 0x10001}));
    const certAsn1 = pki.certificateToAsn1(cert);
    const certBag = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // bagId = certBag
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(pki.oids.certBag).getBytes()),
      // bagValue
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // certId = x509Certificate
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(pki.oids.x509Certificate).getBytes()),
          // certValue (wrapped OCTET STRING)
          asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
              asn1.toDer(certAsn1).getBytes())
          ])
        ])
      ]),
      // bagAttributes with an unknown OID
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // unknown attribute OID
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer('1.2.3.4').getBytes()),
          // attribute values (single OCTET STRING)
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'ignored')
          ])
        ])
      ])
    ]);

    // Wrap the CertBag in a SafeContents and then in a PFX.
    const safeContents = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [certBag]);
    const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(pki.oids.data).getBytes()),
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
          asn1.toDer(safeContents).getBytes())
      ])
    ]);
    const pfx = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
        asn1.integerToDer(3).getBytes()),
      contentInfo,
      null
    ]);

    const pfxObj = pkcs12.pkcs12FromAsn1(pfx, true);
    const certBags = pfxObj.getBags({bagType: pki.oids.certBag});
    assert.ok(certBags[pki.oids.certBag]);
    assert.strictEqual(certBags[pki.oids.certBag].length, 1);
    const bag = certBags[pki.oids.certBag][0];
    // The unknown attribute should be ignored – the bag's attributes object
    // must not contain a key for the unknown OID.
    assert.deepStrictEqual(bag.attributes, {}, 'unknown attributes should be omitted');
  });

  it('should throw when decrypting EncryptedData with a wrong password', function () {
    // Create a password‑protected PFX (key encrypted) and then tamper
    // the password during decryption.
    const pwd = 'correct';
    const pfxAsn1 = pkcs12.toPkcs12Asn1(pki.rsa.generateKeyPair({bits: 512}).privateKey,
                                      null, pwd);
    const der = asn1ToDer(pfxAsn1);
    // Attempt to parse with a wrong password – the decryption step
    // inside _decryptSafeContents should fail.
    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(derToAsn1(der), true, 'wrong');
    }, /Unable to decrypt PKCS#8 ShroudedKeyBag|Failed to decrypt PKCS#12 SafeContents/);
  });
});

/* ----------------------------------------------------------------------
 * Tests for the public getBags() convenience method (covers _getBagsByAttribute)
 * ---------------------------------------------------------------------- */
describe('getBags() filtering logic', function () {
  let pfxObj;

  before(function () {
    const keypair = pki.rsa.generateKeyPair({bits: 1024});
    const cert = createSelfSignedCert(keypair);
    const options = {
      friendlyName: 'myFriendly',
      localKeyId: 'a1b2c3d4e5f6a7b8c9d0' // hex string
    };
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keypair.privateKey, cert, null, options);
    const der = asn1ToDer(pfxAsn1);
    pfxObj = pkcs12.pkcs12FromAsn1(derToAsn1(der), true);
  });

  it('should return bags filtered by friendlyName', function () {
    const result = pfxObj.getBags({friendlyName: 'myFriendly'});
    assert.ok(result.friendlyName);
    assert.strictEqual(result.friendlyName.length, 1);
    const bag = result.friendlyName[0];
    // friendlyName is attached to both key and cert bags – we just need one.
    assert.ok(bag.type === pki.oids.keyBag || bag.type === pki.oids.certBag);
  });

  it('should return bags filtered by localKeyId (hex)', function () {
    const result = pfxObj.getBags({localKeyIdHex: 'a1b2c3d4e5f6a7b8c9d0'});
    assert.ok(result.localKeyId);
    assert.strictEqual(result.localKeyId.length, 1);
    const bag = result.localKeyId[0];
    assert.ok(bag.type === pki.oids.keyBag || bag.type === pki.oids.certBag);
  });

  it('should filter by bagType only when no attribute is supplied', function () {
    const result = pfxObj.getBags({bagType: pki.oids.certBag});
    assert.ok(result[pki.oids.certBag]);
    assert.strictEqual(result[pki.oids.certBag].length, 1);
    const bag = result[pki.oids.certBag][0];
    assert.strictEqual(bag.type, pki.oids.certBag);
  });
});
