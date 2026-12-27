/**
 * Mocha test suite for the internal functions of node‑forge's pkcs12 module.
 *
 * The internal helpers are exercised indirectly through the public API
 * (`toPkcs12Asn1`, `pkcs12FromAsn1`, `generateKey` and the deprecated
 * bag‑search methods).  This approach avoids the need for a library such
 * as `rewire`; the tests remain pure Node + node‑forge.
 *
 * Run with:
 *   mocha pkcs12.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;

// The pkcs12 implementation (exports only the public API)
const pkcs12 = require('node-forge/lib/pkcs12');

describe('node-forge pkcs12 internal behaviour (via public API)', function () {
  // ------------------------------------------------------------
  // Helper: create a tiny RSA key pair and a self‑signed cert.
  // ------------------------------------------------------------
  function generateKeyAndCert() {
    const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, forge.md.sha256.create());
    return {key: keys.privateKey, cert: cert};
  }

  // ------------------------------------------------------------
  // Test data used by several cases
  // ------------------------------------------------------------
  const password = 'test‑password';
  const wrongPassword = 'wrong‑pwd';
  const friendlyName = 'my‑friendly‑name';
  // 20‑byte (SHA‑1 sized) random localKeyId, expressed as hex
  const localKeyIdHex = forge.util.bytesToHex(forge.random.getBytesSync(20));

  let pfxAsn1;      // ASN.1 object produced by toPkcs12Asn1
  let pfxDer;       // DER (binary string) of the above
  let parsedPfx;    // Result of pkcs12FromAsn1 (correct password)

  before(function () {
    // Generate a key / cert pair and wrap it into a PKCS#12 structure.
    const {key, cert} = generateKeyAndCert();

    // Build the PKCS#12 ASN.1 object with all optional attributes.
    const opts = {
      friendlyName: friendlyName,
      localKeyId: localKeyIdHex,
      useMac: true,          // we want a MAC so that MAC verification is exercised
      algorithm: 'aes128',    // default, but explicit for clarity
      count: 2048,
      saltSize: 8
    };
    pfxAsn1 = pkcs12.toPkcs12Asn1(key, cert, password, opts);
    pfxDer = asn1.toDer(pfxAsn1).getBytes();

    // Parse the structure with the correct password – this should succeed
    // and give us a PFX object whose `getBags` method internally uses
    // `_getBagsByAttribute`, `_decodeBagAttributes`, etc.
    parsedPfx = pkcs12.pkcs12FromAsn1(
      asn1.fromDer(pfxDer, true), true, password);
  });

  // -----------------------------------------------------------------
  // 1. _getBagsByAttribute – exercised via getBags() and deprecated APIs
  // -----------------------------------------------------------------
  describe('_getBagsByAttribute (via getBags & deprecated helpers)', function () {
    it('finds a certificate bag by friendlyName', function () {
      const result = parsedPfx.getBags({friendlyName: friendlyName});
      // The result map should contain a key `friendlyName` with one bag
      assert.ok(Array.isArray(result.friendlyName));
      assert.strictEqual(result.friendlyName.length, 1);
      const bag = result.friendlyName[0];
      // Bag type for a certificate bag is the OID for certBag
      assert.strictEqual(bag.type, pki.oids.certBag);
      // The bag should also contain the certificate object
      assert.ok(bag.cert);
      assert.strictEqual(bag.cert.subject.getField('CN').value, 'example.org');
    });

    it('finds the same bag by localKeyId (hex version)', function () {
      const result = parsedPfx.getBags({localKeyIdHex: localKeyIdHex});
      assert.ok(Array.isArray(result.localKeyId));
      assert.strictEqual(result.localKeyId.length, 1);
      const bag = result.localKeyId[0];
      assert.strictEqual(bag.type, pki.oids.certBag);
    });

    it('deprecated getBagsByFriendlyName returns identical bag', function () {
      const deprecated = parsedPfx.getBagsByFriendlyName(friendlyName);
      const modern = parsedPfx.getBags({friendlyName})['friendlyName'];
      assert.deepStrictEqual(deprecated, modern);
    });

    it('deprecated getBagsByLocalKeyId returns identical bag', function () {
      const deprecated = parsedPfx.getBagsByLocalKeyId(
        forge.util.hexToBytes(localKeyIdHex));
      const modern = parsedPfx.getBags({localKeyIdHex})['localKeyId'];
      assert.deepStrictEqual(deprecated, modern);
    });

    it('filters only by bagType when no attribute is supplied', function () {
      // Ask for only keyBag objects – we know the PFX contains a keyBag.
      const result = parsedPfx.getBags({bagType: pki.oids.keyBag});
      assert.ok(Array.isArray(result[pki.oids.keyBag]));
      // There should be exactly one keyBag (the private key we stored)
      assert.strictEqual(result[pki.oids.keyBag].length, 1);
      assert.strictEqual(result[pki.oids.keyBag][0].type, pki.oids.keyBag);
    });
  });

  // -----------------------------------------------------------------
  // 2. MAC verification – exercised via pkcs12FromAsn1
  // -----------------------------------------------------------------
  describe('MAC verification', function () {
    it('accepts the correct password', function () {
      // Already exercised in the `before` hook – re‑run for clarity.
      const pfx = pkcs12.pkcs12FromAsn1(
        asn1.fromDer(pfxDer, true), true, password);
      assert.ok(pfx);
    });

    it('rejects an incorrect password with a MAC error', function () {
      assert.throws(() => {
        pkcs12.pkcs12FromAsn1(
          asn1.fromDer(pfxDer, true), true, wrongPassword);
      }, /PKCS#12 MAC could not be verified/);
    });
  });

  // -----------------------------------------------------------------
  // 3. Behaviour when MAC is disabled (options.useMac = false)
  // -----------------------------------------------------------------
  describe('PKCS#12 without MAC (useMac:false)', function () {
    let pfxNoMacDer;
    before(function () {
      const {key, cert} = generateKeyAndCert();
      const opts = {
        friendlyName,
        localKeyId: localKeyIdHex,
        useMac: false        // no MAC this time
      };
      const asn1Obj = pkcs12.toPkcs12Asn1(key, cert, null, opts);
      pfxNoMacDer = asn1.toDer(asn1Obj).getBytes();
    });

    it('parses successfully regardless of password', function () {
      // No password is required because there is no MAC and the key is not
      // encrypted (password argument is null).
      const pfx = pkcs12.pkcs12FromAsn1(
        asn1.fromDer(pfxNoMacDer, true), true, null);
      // Verify that we can still retrieve the certificate bag.
      const bags = pfx.getBags({friendlyName});
      assert.ok(bags.friendlyName && bags.friendlyName.length === 1);
    });
  });

  // -----------------------------------------------------------------
  // 4. _decodeAuthenticatedSafe – multiple ContentInfo entries
  // -----------------------------------------------------------------
  describe('_decodeAuthenticatedSafe (multiple ContentInfo objects)', function () {
    it('parses a PFX that contains both a certificate and a private key', function () {
      // The PFX we built in the global `before` hook already contains two
      // ContentInfo entries (one for the cert chain, one for the key).  Verify
      // that both safeContents have been decoded.
      assert.strictEqual(parsedPfx.safeContents.length, 2);

      // The first safeContents holds the certificate bag(s)
      const certSafe = parsedPfx.safeContents[0];
      assert.strictEqual(certSafe.encrypted, false);
      assert.ok(Array.isArray(certSafe.safeBags));
      assert.ok(certSafe.safeBags.some(b => b.type === pki.oids.certBag));

      // The second safeContents holds the key bag
      const keySafe = parsedPfx.safeContents[1];
      assert.strictEqual(keySafe.encrypted, false);
      assert.ok(keySafe.safeBags.some(b => b.type === pki.oids.keyBag));
    });
  });

  // -----------------------------------------------------------------
  // 5. _decryptSafeContents – encrypted SafeContents handling
  // -----------------------------------------------------------------
  describe('_decryptSafeContents (encrypted SafeContents)', function () {
    let encryptedDer;
    before(function () {
      const {key, cert} = generateKeyAndCert();
      // Build a PKCS#12 where the private key is encrypted (password supplied)
      const opts = {
        friendlyName,
        localKeyId: localKeyIdHex,
        useMac: true,
        algorithm: 'aes128',
        count: 2048,
        saltSize: 8
      };
      const asn1Obj = pkcs12.toPkcs12Asn1(key, cert, password, opts);
      encryptedDer = asn1.toDer(asn1Obj).getBytes();
    });

    it('decrypts the encrypted key bag with the correct password', function () {
      const pfx = pkcs12.pkcs12FromAsn1(
        asn1.fromDer(encryptedDer, true), true, password);
      // The key bag should be present and contain a privateKey object.
      const keyBags = pfx.getBags({bagType: pki.oids.keyBag}).pki_oids_keyBag;
      // The map key is the bag type OID; fallback to iteration over safeContents:
      const found = pfx.safeContents.some(sc =>
        sc.safeBags.some(b => b.type === pki.oids.keyBag && b.key));
      assert.ok(found, 'Decrypted key bag should contain a private key');
    });

    it('fails to decrypt when an incorrect password is supplied', function () {
      assert.throws(() => {
        pkcs12.pkcs12FromAsn1(
          asn1.fromDer(encryptedDer, true), true, wrongPassword);
      }, /PKCS#12 MAC could not be verified/);
    });
  });

  // -----------------------------------------------------------------
  // 6. _decodeSafeContents – handling of unsupported SafeBag types
  // -----------------------------------------------------------------
  describe('_decodeSafeContents error handling', function () {
    it('throws on an unknown SafeBag type', function () {
      // Clone the valid ASN.1, then replace the bagId OID of the first
      // SafeBag (which is a certBag) with a made‑up OID.
      const cloned = asn1.fromDer(pfxDer, true);
      const contentInfo = cloned.value[1];                     // ContentInfo
      const authSafeOctet = contentInfo.value[1].value[0];      // OCTETSTRING
      const authSafeSeq = asn1.fromDer(authSafeOctet.value, true);
      const certContentInfo = authSafeSeq.value[0];            // first ContentInfo
      const certSafeContents = asn1.fromDer(
        certContentInfo.value[1].value[0], true);              // SafeContents SEQ
      const firstBag = certSafeContents.value[0];              // first SafeBag
      // OID for bagId is the first element of the SafeBag sequence
      firstBag.value[0].value = asn1.oidToDer('1.2.3.4.5.6').getBytes();

      // Serialise and attempt to parse – should raise “Unsupported PKCS#12 SafeBag type.”
      const badDer = asn1.toDer(cloned).getBytes();
      assert.throws(() => {
        pkcs12.pkcs12FromAsn1(
          asn1.fromDer(badDer, true), true, password);
      }, /Unsupported PKCS#12 SafeBag type/);
    });
  });

  // -----------------------------------------------------------------
  // 7. _decodeBagAttributes – ensure only known attributes are decoded
  // -----------------------------------------------------------------
  describe('_decodeBagAttributes (attribute decoding)', function () {
    it('decodes friendlyName and localKeyId correctly', function () {
      // The PFX we built already contains those two attributes.
      const bags = parsedPfx.getBags({friendlyName});
      const bag = bags.friendlyName[0];
      // The `attributes` map should contain both keys.
      assert.ok(bag.attributes.friendlyName);
      assert.ok(bag.attributes.localKeyId);
      // Values are stored as arrays of raw bytes.
      assert.strictEqual(
        bag.attributes.friendlyName[0],
        forge.util.encodeUtf16(friendlyName)); // BMPSTRING stores UTF‑16BE
      assert.strictEqual(
        forge.util.bytesToHex(bag.attributes.localKeyId[0]),
        localKeyIdHex);
    });
  });

  // -----------------------------------------------------------------
  // 8. ContentInfo contentType validation (unsupported type)
  // -----------------------------------------------------------------
  describe('ContentInfo contentType validation', function () {
    it('rejects a PFX whose ContentInfo contentType is not data', function () {
      // Clone the original ASN.1 and replace the contentType OID with
      // `encryptedData` (which is not supported for the top‑level authSafe).
      const cloned = asn1.fromDer(pfxDer, true);
      const contentInfo = cloned.value[1]; // the top‑level ContentInfo
      // contentInfo[0] is the OID node
      contentInfo.value[0].value = asn1.oidToDer(pki.oids.encryptedData).getBytes();

      const badDer = asn1.toDer(cloned).getBytes();
      assert.throws(() => {
        pkcs12.pkcs12FromAsn1(
          asn1.fromDer(badDer, true), true, password);
      }, /Only PKCS#12 PFX in password integrity mode supported/);
    });
  });
});
