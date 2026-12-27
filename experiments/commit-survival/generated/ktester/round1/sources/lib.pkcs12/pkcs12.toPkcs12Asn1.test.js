const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;
const util = forge.util;

/**
 * Helper to convert DER encoded INTEGER bytes to a JavaScript number.
 * node-forge represents the INTEGER value as a raw byte string.
 */
function derIntegerToNumber(bytes) {
  // Convert to hex then parse as unsigned integer.
  const hex = util.bytesToHex(bytes);
  return parseInt(hex, 16);
}

/**
 * Helper to retrieve the first SafeBag from a PKCS#12 ASN.1 structure.
 * Returns the SafeBag object (decoded, not raw ASN.1) so we can inspect its
 * EncryptedPrivateKeyInfo.
 */
function getFirstSafeBag(p12Asn1) {
  // Decode the ASN.1 into a PKCS#12 object and grab the first SafeBag.
  const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
  // The first SafeContents holds the first SafeBag.
  return p12.safeContents[0].safeBags[0];
}

/* -------------------------------------------------------------------------- */
/* Test Suite                                                                 */
/* -------------------------------------------------------------------------- */
describe('pkcs12.toPkcs12Asn1', function () {
  // Objects that will be reused across tests
  let keyPair;
  let cert; // self‑signed certificate (used as leafCert)
  let leafCert;
  let intermediateCert;
  const password = 'test-pass';
  const friendlyName = 'my-key';
  const localKeyIdHex = 'deadbeefcafebabe0123456789abcdef01234567';

  // Generate a small RSA key pair and a self‑signed certificate once for the suite.
  before(function () {
    // generateKeyPair is synchronous for small key sizes (e.g., 512 bits)
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // leaf certificate (self‑signed)
    leafCert = node_forge.pki.createCertificate();
    leafCert.publicKey = keyPair.publicKey;
    leafCert.serialNumber = '01';
    const now = new Date();
    leafCert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
    leafCert.validity.notAfter = new Date(now.getTime() + 60000); // 1 min later
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    leafCert.setSubject(attrs);
    leafCert.setIssuer(attrs);
    leafCert.sign(keyPair.privateKey, node_forge.md.sha256.create());

    // intermediate certificate (another self‑signed cert)
    const interKeyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    intermediateCert = node_forge.pki.createCertificate();
    intermediateCert.publicKey = interKeyPair.publicKey;
    intermediateCert.serialNumber = '02';
    intermediateCert.validity.notBefore = leafCert.validity.notBefore;
    intermediateCert.validity.notAfter = leafCert.validity.notAfter;
    intermediateCert.setSubject([{ name: 'commonName', value: 'intermediate.org' }]);
    intermediateCert.setIssuer([{ name: 'commonName', value: 'intermediate.org' }]);
    intermediateCert.sign(interKeyPair.privateKey, node_forge.md.sha256.create());

    // expose leafCert via the older variable name used in some tests
    cert = leafCert;
  });

  after(function () {
    keyPair = null;
    cert = leafCert = intermediateCert = null;
  });

  it('should create a valid PKCS#12 ASN.1 structure with a password and options', function () {
    const options = {
      friendlyName: friendlyName,
      localKeyId: localKeyIdHex,
      generateLocalKeyId: false, // we provide our own ID
      useMac: true,
      saltSize: 8,
      count: 2048,
      algorithm: 'aes128'
    };

    // Call the focal function
    const p12Asn1 = node_forge.pkcs12.toPkcs12Asn1(
      keyPair.privateKey,
      cert,
      password,
      options
    );

    // Basic sanity checks on the returned ASN.1 object
    assert.strictEqual(p12Asn1.tagClass, node_forge.asn1.Class.UNIVERSAL);
    assert.strictEqual(p12Asn1.type, node_forge.asn1.Type.SEQUENCE);
    assert.ok(Array.isArray(p12Asn1.value));
    // version should be INTEGER 3
    const versionObj = p12Asn1.value[0];
    assert.strictEqual(versionObj.type, node_forge.asn1.Type.INTEGER);
    assert.strictEqual(parseInt(node_forge.util.bytesToHex(versionObj.value), 16), 3);
  });

  it('should round‑trip: encode then decode back to the original key and certificate', function () {
    const options = {
      friendlyName,
      localKeyId: localKeyIdHex,
      generateLocalKeyId: false,
      useMac: true,
      saltSize: 8,
      count: 2048,
      algorithm: 'aes128'
    };

    const p12Asn1 = node_forge.pkcs12.toPkcs12Asn1(
      keyPair.privateKey,
      cert,
      password,
      options
    );

    // Decode the ASN.1 structure back into a PKCS#12 object
    const p12 = node_forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, password);

    // Retrieve the (encrypted) key bag – it will be a pkcs8ShroudedKeyBag
    const keyBags = p12.getBags({ bagType: node_forge.pki.oids.pkcs8ShroudedKeyBag });
    assert.ok(keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag], 'key bag not found');
    const retrievedKey = keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag][0].key;
    // Compare PEM representations (they should be equivalent)
    const originalPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
    const retrievedPem = node_forge.pki.privateKeyToPem(retrievedKey);
    assert.strictEqual(originalPem, retrievedPem, 'private key mismatch after round‑trip');

    // Retrieve the certificate bag
    const certBags = p12.getBags({ bagType: node_forge.pki.oids.certBag });
    assert.ok(certBags[node_forge.pki.oids.certBag], 'certificate bag not found');
    const retrievedCert = certBags[node_forge.pki.oids.certBag][0].cert;
    const originalCertPem = node_forge.pki.certificateToPem(cert);
    const retrievedCertPem = node_forge.pki.certificateToPem(retrievedCert);
    assert.strictEqual(originalCertPem, retrievedCertPem, 'certificate mismatch after round‑trip');

    // Verify that the bag attributes were correctly stored
    const firstBagAttrs = certBags[node_forge.pki.oids.certBag][0].attributes;
    assert.ok(firstBagAttrs.friendlyName, 'friendlyName attribute missing');
    assert.strictEqual(firstBagAttrs.friendlyName[0], friendlyName);
    assert.ok(firstBagAttrs.localKeyId, 'localKeyId attribute missing');
    // localKeyId is stored as raw bytes; compare hex representations
    const storedLocalKeyIdHex = node_forge.util.bytesToHex(firstBagAttrs.localKeyId[0]);
    assert.strictEqual(storedLocalKeyIdHex, localKeyIdHex);
  });

  it('defaults, no key, no cert – produces empty AuthenticatedSafe with MAC', function () {
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, null, null, {});
    // top‑level SEQUENCE
    assert.strictEqual(p12Asn1.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(p12Asn1.type, asn1.Type.SEQUENCE);
    // version = 3
    const versionObj = p12Asn1.value[0];
    assert.strictEqual(versionObj.type, asn1.Type.INTEGER);
    assert.strictEqual(derIntegerToNumber(versionObj.value), 3);
    // one ContentInfo with empty OCTET STRING
    const contentInfo = p12Asn1.value[1];
    const octet = contentInfo.value[1].value[0];
    assert.strictEqual(octet.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(octet.value, '');
    // MAC present (third element)
    assert.ok(p12Asn1.value[2], 'macData should be present');
    // default iteration count = 2048
    const macIter = p12Asn1.value[2].value[2];
    assert.strictEqual(macIter.type, asn1.Type.INTEGER);
    assert.strictEqual(derIntegerToNumber(macIter.value), 2048);
  });

  it('unencrypted key, generated localKeyId, default MAC', function () {
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, null, null, {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const bags = p12.getBags({ bagType: pki.oids.keyBag });
    const keyBag = bags[pki.oids.keyBag][0];
    assert.strictEqual(keyBag.type, pki.oids.keyBag);
    // localKeyId attribute should exist and be 20 bytes long
    assert.ok(keyBag.attributes.localKeyId, 'localKeyId attribute missing');
    assert.strictEqual(keyBag.attributes.localKeyId[0].length, 20);
    // MAC present
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('encrypted key, generated localKeyId, default MAC', function () {
    const pwd = 's3cr3t';
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, null, pwd, {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, pwd);
    const bags = p12.getBags({ bagType: pki.oids.pkcs8ShroudedKeyBag });
    const keyBag = bags[pki.oids.pkcs8ShroudedKeyBag][0];
    assert.strictEqual(keyBag.type, pki.oids.pkcs8ShroudedKeyBag);
    assert.ok(keyBag.attributes.localKeyId, 'localKeyId attribute missing');
    assert.strictEqual(keyBag.attributes.localKeyId[0].length, 20);
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('certificate only, default options, generated localKeyId', function () {
    const pem = pki.certificateToPem(leafCert);
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, pem, null, {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const bags = p12.getBags({ bagType: pki.oids.certBag });
    const certBag = bags[pki.oids.certBag][0];
    assert.strictEqual(certBag.type, pki.oids.certBag);
    assert.ok(certBag.attributes.localKeyId, 'localKeyId missing');
    assert.strictEqual(certBag.attributes.localKeyId[0].length, 20);
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('certificate chain with friendlyName – attributes only on first certBag', function () {
    const chain = [
      pki.certificateToPem(leafCert),
      pki.certificateToPem(intermediateCert)
    ];
    const options = { friendlyName: 'My Cert Chain' };
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, chain, null, options);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const bags = p12.getBags({ bagType: pki.oids.certBag });
    const safeBags = bags[pki.oids.certBag];
    assert.strictEqual(safeBags.length, 2);
    const first = safeBags[0];
    const second = safeBags[1];
    // first bag attributes
    assert.ok(first.attributes.localKeyId, 'first bag missing localKeyId');
    assert.strictEqual(first.attributes.localKeyId[0].length, 20);
    assert.ok(first.attributes.friendlyName, 'first bag missing friendlyName');
    assert.strictEqual(first.attributes.friendlyName[0], 'My Cert Chain');
    // second bag should have no attributes
    assert.deepStrictEqual(second.attributes, {}, 'second bag should have no attributes');
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('explicit localKeyId hex, generateLocalKeyId disabled', function () {
    const opts = {
      localKeyId: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
      generateLocalKeyId: false
    };
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, null, null, opts);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const bags = p12.getBags({ bagType: pki.oids.keyBag });
    const keyBag = bags[pki.oids.keyBag][0];
    const stored = keyBag.attributes.localKeyId[0];
    assert.strictEqual(stored, util.hexToBytes('a1b2c3d4e5f60718293a4b5c6d7e8f90'));
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('MAC disabled via options.useMac = false', function () {
    const pem = pki.certificateToPem(leafCert);
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, pem, null, { useMac: false });
    // only version and ContentInfo should be present
    assert.strictEqual(p12Asn1.value.length, 2);
    assert.strictEqual(p12Asn1.value[2], undefined);
  });

  it('custom MAC iteration count and salt size', function () {
    const pem = pki.certificateToPem(leafCert);
    const opts = { count: 4096, saltSize: 12, useMac: true };
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, pem, 'pwd', opts);
    const macData = p12Asn1.value[2];
    // macData.value[1] → macSalt OCTETSTRING
    const macSalt = macData.value[1];
    assert.strictEqual(macSalt.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(macSalt.value.length, 12);
    // macData.value[2] → iterations INTEGER
    const macIter = macData.value[2];
    assert.strictEqual(macIter.type, asn1.Type.INTEGER);
    assert.strictEqual(derIntegerToNumber(macIter.value), 4096);
  });

  it('key and certificate together – shared localKeyId', function () {
    const pem = pki.certificateToPem(leafCert);
    const pwd = 'p@ss';
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, pem, pwd, {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, pwd);
    // two SafeContents (certificate first, then encrypted key)
    assert.strictEqual(p12.safeContents.length, 2);
    const certBag = p12.getBags({ bagType: pki.oids.certBag })[pki.oids.certBag][0];
    const keyBag = p12.getBags({ bagType: pki.oids.pkcs8ShroudedKeyBag })[pki.oids.pkcs8ShroudedKeyBag][0];
    const certId = certBag.attributes.localKeyId[0];
    const keyId = keyBag.attributes.localKeyId[0];
    assert.strictEqual(certId, keyId, 'localKeyId should be identical for both bags');
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('generateLocalKeyId disabled, no explicit localKeyId', function () {
    const pem = pki.certificateToPem(leafCert);
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, pem, null, { generateLocalKeyId: false });
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const certBag = p12.getBags({ bagType: pki.oids.certBag })[pki.oids.certBag][0];
    assert.deepStrictEqual(certBag.attributes, {}, 'bag should have no attributes');
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('explicit localKeyId together with friendlyName', function () {
    const pem = pki.certificateToPem(leafCert);
    const opts = {
      localKeyId: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
      friendlyName: 'MyKey',
      generateLocalKeyId: false
    };
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, pem, null, opts);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const certBag = p12.getBags({ bagType: pki.oids.certBag })[pki.oids.certBag][0];
    assert.strictEqual(certBag.attributes.localKeyId[0],
      util.hexToBytes('a1b2c3d4e5f60718293a4b5c6d7e8f90'));
    assert.strictEqual(certBag.attributes.friendlyName[0], 'MyKey');
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('empty certificate array – still produces MAC', function () {
    // Passing null (no cert) is the supported way to indicate “no certificates”.
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, null, null, {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    assert.strictEqual(p12.safeContents.length, 0);
    // ensure DER length > 0 (i.e., something was generated)
    const derBytes = asn1.toDer(p12Asn1).getBytes();
    assert.ok(derBytes.length > 0);
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('empty string password encrypts key', function () {
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, null, '', {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, '');
    const bags = p12.getBags({ bagType: pki.oids.pkcs8ShroudedKeyBag });
    const keyBag = bags[pki.oids.pkcs8ShroudedKeyBag][0];
    assert.strictEqual(keyBag.type, pki.oids.pkcs8ShroudedKeyBag);
    assert.ok(keyBag.attributes.localKeyId, 'localKeyId should be present');
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('encrypted key with MAC disabled', function () {
    const pwd = 'secret';
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, null, pwd, { useMac: false });
    // top‑level should have only version and ContentInfo
    assert.strictEqual(p12Asn1.value.length, 2);
    assert.strictEqual(p12Asn1.value[2], undefined);
    // still encrypted
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, pwd);
    const bags = p12.getBags({ bagType: pki.oids.pkcs8ShroudedKeyBag });
    assert.ok(bags[pki.oids.pkcs8ShroudedKeyBag], 'encrypted key bag missing');
  });

  it('certificate supplied as parsed object', function () {
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(null, leafCert, null, {});
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, true, null);
    const certBag = p12.getBags({ bagType: pki.oids.certBag })[pki.oids.certBag][0];
    assert.strictEqual(certBag.type, pki.oids.certBag);
    assert.ok(certBag.attributes.localKeyId, 'localKeyId missing');
    assert.strictEqual(certBag.attributes.localKeyId[0].length, 20);
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });

  it('custom encryption algorithm (3des)', function () {
    const opts = { algorithm: '3des' };
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keyPair.privateKey, null, 'pwd', opts);
    // Retrieve the first SafeBag (encrypted key) via helper
    const safeBag = getFirstSafeBag(p12Asn1);
    // The bagValue is an EncryptedPrivateKeyInfo object
    const encryptedInfo = safeBag.bagValue;
    // encryptionAlgorithm is an object with algorithmOid
    const oid = encryptedInfo.encryptionAlgorithm.algorithmOid;
    // OID for pbeWithSHAAnd3KeyTripleDES-CBC
    const expectedOid = '1.2.840.113549.1.12.1.3';
    assert.strictEqual(oid, expectedOid, 'encryption algorithm OID should match 3DES PBE OID');
    assert.ok(p12Asn1.value[2], 'macData should be present');
  });
});
