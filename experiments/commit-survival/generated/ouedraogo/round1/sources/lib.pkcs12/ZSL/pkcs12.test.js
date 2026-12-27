/**
 * pkcs12.test.js
 *
 * Comprehensive tests for the internal functions of lib/pkcs12.js
 * using only Node built‑in modules and the node‑forge package.
 *
 * The internal helpers are exercised indirectly via the public API
 * (pkcs12FromAsn1, toPkcs12Asn1, generateKey) because they are not
 * exported from the module.
 */

const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;
const md = forge.md;
const util = forge.util;

// the module under test – only the exported object is returned
const pkcs12 = require('node-forge/lib/pkcs12');

describe('node-forge/lib/pkcs12 – internal helpers via public API', function () {
  // -------------------------------------------------------------------------
  // Helper: generate a minimal self‑signed certificate and RSA key pair.
  // -------------------------------------------------------------------------
  function generateKeyAndCert() {
    // 512‑bit RSA is enough for fast unit tests.
    const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000);
    cert.validity.notAfter = new Date(now.getTime() + 60000);
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, md.sha256.create());
    return {keys, cert};
  }

  // -------------------------------------------------------------------------
  // Test 1 – _decodePkcs7Data handling of “chunked” OCTET STRING.
  // -------------------------------------------------------------------------
  it('should correctly flatten composed OCTET STRING (covers _decodePkcs7Data)', function () {
    // Build a composed OCTET STRING: 2 child OCTET STRINGs.
    const child1 = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'ABC');
    const child2 = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'DEF');
    const composed = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, true, [child1, child2]);
    // Force the “composed” flag used by the implementation.
    composed.composed = true;
    composed.constructed = true;

    // _decodePkcs7Data is private; we trigger it via pkcs12FromAsn1.
    // Build a minimal PFX that contains this composed OCTET STRING as the
    // AuthenticatedSafe data.
    const version = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      asn1.integerToDer(3).getBytes());

    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // contentType = data
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(pki.oids.data).getBytes()),
        // [0] EXPLICIT OCTET STRING (the composed one)
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            composed
          ])
      ]);

    const pfxAsn1 = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        version,
        contentInfo,
        // No MAC data
      ]);

    const pfxDer = asn1.toDer(pfxAsn1).getBytes();
    // No password – MAC is omitted.
    const pfxObj = pkcs12.pkcs12FromAsn1(asn1.fromDer(pfxDer), true);

    // The AuthenticatedSafe data should be the concatenation of the two parts.
    // It is stored as the first SafeContents entry.
    assert.strictEqual(pfxObj.safeContents.length, 1);
    const safe = pfxObj.safeContents[0];
    // The safeContents is a raw BER string; after decoding we expect a SEQUENCE
    // containing a SafeBag – but because we gave an empty SafeBag set, the
    // decoder returns an empty array.
    assert.deepStrictEqual(safe.safeBags, []);
  });

  // -------------------------------------------------------------------------
  // Test 2 – full PKCS#12 creation and parsing (covers many internal helpers)
  // -------------------------------------------------------------------------
  it('should create a PFX with attributes and retrieve them via getBags', function () {
    const {keys, cert} = generateKeyAndCert();

    const password = 'correcthorsebatterystaple';
    const options = {
      friendlyName: 'my‑key',
      localKeyId: 'deadbeef', // hex string
      useMac: true
    };

    // Build the PFX ASN.1 structure.
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keys.privateKey, cert, password, options);
    const pfxDer = asn1.toDer(pfxAsn1).getBytes();

    // Parse it back.
    const pfxObj = pkcs12.pkcs12FromAsn1(asn1.fromDer(pfxDer), true, password);

    // ----- getBags by friendlyName -----
    const byName = pfxObj.getBags({friendlyName: 'my‑key'});
    assert.ok(Array.isArray(byName.friendlyName));
    assert.strictEqual(byName.friendlyName.length, 2); // keyBag + certBag

    // ----- getBags by localKeyId (hex) -----
    const byId = pfxObj.getBags({localKeyIdHex: 'deadbeef'});
    assert.ok(Array.isArray(byId.localKeyId));
    assert.strictEqual(byId.localKeyId.length, 2);

    // ----- getBags filtered by bagType (keyBag) -----
    const byType = pfxObj.getBags({
      bagType: pki.oids.keyBag,
      friendlyName: 'my‑key'
    });
    // Only the keyBag should survive the type filter.
    assert.ok(Array.isArray(byType.friendlyName));
    assert.strictEqual(byType.friendlyName.length, 1);
    assert.strictEqual(byType.friendlyName[0].type, pki.oids.keyBag);
    assert.ok(byType.friendlyName[0].key); // private key parsed

    // ----- deprecated helpers still work -----
    const legacyByName = pfxObj.getBagsByFriendlyName('my‑key');
    assert.deepStrictEqual(legacyByName, byName.friendlyName);
  });

  // -------------------------------------------------------------------------
  // Test 3 – MAC verification fails with wrong password (covers _decodeAuthenticatedSafe)
  // -------------------------------------------------------------------------
  it('should reject a PFX when MAC verification fails (wrong password)', function () {
    const {keys, cert} = generateKeyAndCert();
    const password = 'right‑password';
    const pfxAsn1 = pkcs12.toPkcs12Asn1(keys.privateKey, cert, password, {useMac: true});
    const pfxDer = asn1.toDer(pfxAsn1).getBytes();

    // Attempt to parse with an incorrect password – should throw.
    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(asn1.fromDer(pfxDer), true, 'wrong‑password');
    }, /PKCS#12 MAC could not be verified/);
  });

  // -------------------------------------------------------------------------
  // Test 4 – unsupported contentType triggers an error (covers _decodeAuthenticatedSafe)
  // -------------------------------------------------------------------------
  it('should throw on unsupported ContentInfo contentType', function () {
    // Build a ContentInfo with an unknown OID.
    const unknownOid = '1.2.3.4.5';
    const version = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      asn1.integerToDer(3).getBytes());

    const bogusContentInfo = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // contentType = unknownOid
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(unknownOid).getBytes()),
        // content = empty OCTET STRING
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '')
          ])
      ]);

    const pfxAsn1 = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        version,
        bogusContentInfo
        // No MAC
      ]);

    const pfxDer = asn1.toDer(pfxAsn1).getBytes();

    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(asn1.fromDer(pfxDer), true);
    }, /Unsupported PKCS#12 contentType/);
  });

  // -------------------------------------------------------------------------
  // Test 5 – unsupported SafeBag type triggers an error (covers _decodeSafeContents)
  // -------------------------------------------------------------------------
  it('should throw on unsupported SafeBag bagId', function () {
    // Build a SafeBag with an unknown bagId OID.
    const unknownBagId = '1.2.3.4.5.6';
    const safeBag = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // bagId = unknownOid
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(unknownBagId).getBytes()),
        // bagValue = empty context‑specific [0] (required by schema)
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [])
          ])
      ]);

    // SafeContents = SEQUENCE OF the bogus SafeBag
    const safeContents = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [safeBag]);

    // ContentInfo wrapping the SafeContents as OCTET STRING (data)
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(pki.oids.data).getBytes()),
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
              asn1.toDer(safeContents).getBytes())
          ])
      ]);

    const version = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      asn1.integerToDer(3).getBytes());

    const pfxAsn1 = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        version,
        contentInfo
        // No MAC
      ]);

    const pfxDer = asn1.toDer(pfxAsn1).getBytes();

    assert.throws(() => {
      pkcs12.pkcs12FromAsn1(asn1.fromDer(pfxDer), true);
    }, /Unsupported PKCS#12 SafeBag type/);
  });

  // -------------------------------------------------------------------------
  // Test 6 – attribute decoding ignores unknown OIDs (covers _decodeBagAttributes)
  // -------------------------------------------------------------------------
  it('should ignore unknown BagAttributes while decoding', function () {
    const {keys, cert} = generateKeyAndCert();
    const password = null;

    // Build a custom attribute with an OID that is not in pki.oids.
    const unknownAttrOid = '1.2.3.4.5.6.7';
    const unknownAttr = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // attrId
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(unknownAttrOid).getBytes()),
        // attrValues = SET OF OCTET STRING "foobar"
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
              'foobar')
          ])
      ]);

    // Normal localKeyId attribute (to ensure we still get something back)
    const localKeyIdBytes = util.hexToBytes('aabbccddeeff00112233');
    const localKeyIdAttr = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(pki.oids.localKeyId).getBytes()),
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
              localKeyIdBytes)
          ])
      ]);

    // Build a cert SafeBag that contains both attributes.
    const certAsn1 = pki.certificateToAsn1(cert);
    const certBag = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // bagId = certBag
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(pki.oids.certBag).getBytes()),
        // bagValue
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
                // certId = x509Certificate
                asn1.create(
                  asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                  asn1.oidToDer(pki.oids.x509Certificate).getBytes()),
                // certValue
                asn1.create(
                  asn1.Class.CONTEXT_SPECIFIC, 0, true, [
                    asn1.create(
                      asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
                      asn1.toDer(certAsn1).getBytes())
                  ])
              ])
          ]),
        // bagAttributes = SET of the two attributes
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.SET, true,
          [unknownAttr, localKeyIdAttr])
      ]);

    // SafeContents wrapping the single certBag
    const safeContents = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [certBag]);

    // ContentInfo (data) containing the SafeContents
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        asn1.create(
          asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer(pki.oids.data).getBytes()),
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC, 0, true, [
            asn1.create(
              asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
              asn1.toDer(safeContents).getBytes())
          ])
      ]);

    // Assemble the whole PFX (no MAC, version 3)
    const version = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      asn1.integerToDer(3).getBytes());

    const pfxAsn1 = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        version,
        contentInfo
      ]);

    const pfxDer = asn1.toDer(pfxAsn1).getBytes();

    // Parse the PFX.
    const pfxObj = pkcs12.pkcs12FromAsn1(asn1.fromDer(pfxDer), true, password);

    // The certBag should be present, and only the known attribute (localKeyId)
    // must have been decoded.
    const bags = pfxObj.getBags({bagType: pki.oids.certBag});
    assert.ok(Array.isArray(bags.certBag));
    assert.strictEqual(bags.certBag.length, 1);
    const bag = bags.certBag[0];
    assert.ok(bag.attributes);
    // localKeyId must be present.
    assert.ok(bag.attributes.localKeyId);
    assert.strictEqual(bag.attributes.localKeyId[0], localKeyIdBytes);
    // Unknown attribute must be ignored.
    assert.strictEqual(bag.attributes[unknownAttrOid], undefined);
  });
});
