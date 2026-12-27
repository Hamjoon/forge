/**
 * Mocha test suite for the internal functions of node‑forge's pkcs12 module.
 *
 * The tests cover:
 *  - Exported API sanity check
 *  - _decodePkcs7Data (normal and composed OCTET STRING)
 *  - _getBagsByAttribute (filtering logic)
 *  - _decodeBagAttributes (known & unknown OIDs)
 *  - _decodeSafeContents (strict / non‑strict handling of empty data)
 *  - _decodeAuthenticatedSafe (full round‑trip using a generated PFX)
 *  - _decryptSafeContents (validation error path)
 *
 * The module is imported directly from its source file:
 *   const pkcs12 = require('node-forge/lib/pkcs12');
 *
 * Only Node's built‑in `assert` module and `node-forge` are used.
 */

'use strict';
const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;
const util = forge.util;

// The pkcs12 module (contains the internal helpers we want to test)
const pkcs12 = require('node-forge/lib/pkcs12');

/* -------------------------------------------------------------------------- */
/* Helper: create a minimal self‑signed certificate and RSA key pair            */
function generateKeyAndCert() {
  // small key for speed in tests
  const kp = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  const cert = pki.createCertificate();
  cert.publicKey = kp.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{name: 'commonName', value: 'test.example.com'}];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(kp.privateKey, forge.md.sha256.create());
  return {key: kp.privateKey, cert};
}

/* -------------------------------------------------------------------------- */
/* 1. Exported API sanity check                                                */
describe('pkcs12 module exports', function () {
  it('should expose the public API functions', function () {
    assert.strictEqual(typeof pkcs12.pkcs12FromAsn1, 'function');
    assert.strictEqual(typeof pkcs12.toPkcs12Asn1, 'function');
    assert.strictEqual(typeof pkcs12.generateKey, 'function');
  });
});

/* -------------------------------------------------------------------------- */
/* 2. _decodePkcs7Data – composed vs. simple OCTET STRING                     */
describe('_decodePkcs7Data', function () {
  it('should return the same object when data is not composed', function () {
    const simple = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'hello world');
    const result = pkcs12._decodePkcs7Data(simple);
    assert.strictEqual(result, simple);
    assert.strictEqual(result.value, 'hello world');
  });

  it('should flatten a composed OCTET STRING into a simple one', function () {
    // Construct a composed OCTET STRING: SEQUENCE OF two OCTET STRING chunks
    const chunk1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'hello ');
    const chunk2 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'world');
    const composed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      true, // constructed flag => composed
      [chunk1, chunk2]);
    // Mark the flag used by the implementation
    composed.composed = true;

    const result = pkcs12._decodePkcs7Data(composed);
    assert.strictEqual(result.composed, false);
    assert.strictEqual(result.constructed, false);
    assert.strictEqual(result.value, 'hello world');
  });
});

/* -------------------------------------------------------------------------- */
/* 3. _getBagsByAttribute – filtering logic                                   */
describe('_getBagsByAttribute', function () {
  const mockSafeContents = [
    {
      safeBags: [
        {
          type: '1.2.3.4',
          attributes: {
            localKeyId: ['\x01\x02'],
            friendlyName: ['myKey']
          }
        },
        {
          type: '1.2.3.5',
          attributes: {
            friendlyName: ['other']
          }
        }
      ]
    },
    {
      safeBags: [
        {
          type: '1.2.3.4',
          attributes: {
            localKeyId: ['\x01\x02'],
            friendlyName: ['myKey']
          }
        }
      ]
    }
  ];

  it('should return all bags when attrName is null', function () {
    const result = pkcs12._getBagsByAttribute(mockSafeContents, null, null);
    assert.strictEqual(result.length, 3);
  });

  it('should filter by attribute name/value', function () {
    const result = pkcs12._getBagsByAttribute(
      mockSafeContents,
      'friendlyName',
      'myKey');
    assert.strictEqual(result.length, 2);
    result.forEach(bag => {
      assert.ok(bag.attributes.friendlyName.includes('myKey'));
    });
  });

  it('should also filter by bag type when supplied', function () {
    const result = pkcs12._getBagsByAttribute(
      mockSafeContents,
      'friendlyName',
      'myKey',
      '1.2.3.4'); // only type 1.2.3.4 should match
    assert.strictEqual(result.length, 2);
    result.forEach(bag => assert.strictEqual(bag.type, '1.2.3.4'));
  });

  it('should return empty array when nothing matches', function () {
    const result = pkcs12._getBagsByAttribute(
      mockSafeContents,
      'friendlyName',
      'non‑existent');
    assert.deepStrictEqual(result, []);
  });
});

/* -------------------------------------------------------------------------- */
/* 4. _decodeBagAttributes – handling known & unknown OIDs                    */
describe('_decodeBagAttributes', function () {
  it('should decode known attributes (localKeyId, friendlyName)', function () {
    // Build a SET OF two attributes
    const localKeyIdAttr = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // attrId (OID for localKeyId)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(pki.oids.localKeyId).getBytes()),
        // attrValues (SET of OCTET STRING)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              '\xAA\xBB')
          ])
      ]);

    const friendlyNameAttr = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // attrId (OID for friendlyName)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(pki.oids.friendlyName).getBytes()),
        // attrValues (SET of BMPSTRING)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.BMPSTRING,
              false,
              'myFriendly')
          ])
      ]);

    const attrsSet = [localKeyIdAttr, friendlyNameAttr];
    const decoded = pkcs12._decodeBagAttributes(attrsSet);

    assert.deepStrictEqual(decoded[pki.oids.localKeyId], ['\xAA\xBB']);
    assert.deepStrictEqual(decoded[pki.oids.friendlyName], ['myFriendly']);
  });

  it('should silently ignore unknown attribute OIDs', function () {
    const unknownAttr = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // random OID not defined in pki.oids
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer('1.2.999.999').getBytes()),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              'ignored')
          ])
      ]);

    const decoded = pkcs12._decodeBagAttributes([unknownAttr]);
    assert.deepStrictEqual(decoded, {}); // nothing decoded
  });
});

/* -------------------------------------------------------------------------- */
/* 5. _decodeSafeContents – strict vs. non‑strict empty handling               */
describe('_decodeSafeContents', function () {
  it('should return an empty array when not strict and data is empty', function () {
    const emptyDer = ''; // zero‑length string
    const result = pkcs12._decodeSafeContents(emptyDer, false, null);
    assert.deepStrictEqual(result, []);
  });

  it('should throw when strict mode receives empty data', function () {
    const emptyDer = '';
    assert.throws(() => {
      pkcs12._decodeSafeContents(emptyDer, true, null);
    }, /PKCS#12 SafeContents expected to be a SEQUENCE OF SafeBag/);
  });
});

/* -------------------------------------------------------------------------- */
/* 6. _decryptSafeContents – validation error path                             */
describe('_decryptSafeContents', function () {
  it('should throw a validation error for malformed EncryptedData', function () {
    // Build a minimal (invalid) ASN.1 structure that does NOT match
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      []); // empty sequence – definitely not a valid EncryptedData
    assert.throws(() => {
      pkcs12._decryptSafeContents(malformed, 'anyPassword');
    }, /Cannot read EncryptedContentInfo/);
  });
});

/* -------------------------------------------------------------------------- */
/* 7. Full round‑trip: generate a PFX, decode AuthenticatedSafe, and verify   */
/*    that internal helpers are exercised correctly.                          */
describe('Full PKCS#12 round‑trip (integration of internal helpers)', function () {
  const password = 'testPassword';
  const {key, cert} = generateKeyAndCert();
  let pfxAsn1, pfxDer, pfxObj;

  before(function () {
    // 1) Create a PFX ASN.1 object (contains cert + private key)
    pfxAsn1 = pkcs12.toPkcs12Asn1(key, cert, password, {
      friendlyName: 'myKey',
      localKeyId: '0102030405',
      useMac: true
    });
    pfxDer = asn1.toDer(pfxAsn1).getBytes();

    // 2) Parse the DER back into an ASN.1 object (used for extracting authSafe)
    pfxObj = asn1.fromDer(pfxDer);
  });

  it('pkcs12FromAsn1 should successfully parse the generated PFX', function () {
    const parsed = pkcs12.pkcs12FromAsn1(pfxObj, true, password);
    // should have version 3 and two safeContents (cert + key)
    assert.strictEqual(parsed.version, 3);
    assert.strictEqual(parsed.safeContents.length, 2);
    // each safeContents should contain exactly one bag
    parsed.safeContents.forEach(sc => assert.strictEqual(sc.safeBags.length, 1));
  });

  it('_decodeAuthenticatedSafe should fill a custom PFX holder correctly', function () {
    // Extract the AuthenticatedSafe OCTET STRING from the outer PFX structure
    // Structure: PFX -> ContentInfo -> [0] EXPLICIT OCTETSTRING (AuthenticatedSafe)
    const contentInfo = pfxObj.value[1]; // second element of the outer SEQUENCE
    const authSafeOctet = contentInfo.value[1].value[0]; // content[0] (OCTETSTRING)
    const authSafeBytes = authSafeOctet.value; // raw BER bytes of AuthenticatedSafe

    // Prepare a minimal holder that mimics the object created inside pkcs12FromAsn1
    const holder = { safeContents: [] };
    pkcs12._decodeAuthenticatedSafe(holder, authSafeBytes, true, password);

    // After decoding we expect the same layout as the full parser
    assert.strictEqual(holder.safeContents.length, 2);
    holder.safeContents.forEach(sc => {
      assert.strictEqual(sc.safeBags.length, 1);
      const bag = sc.safeBags[0];
      // each bag must have a type and possibly attributes
      assert.ok(bag.type);
      // friendlyName attribute should be present on both bags (set on first bag)
      if (bag.type === pki.oids.certBag) {
        assert.ok(bag.attributes.friendlyName);
        assert.strictEqual(bag.attributes.friendlyName[0], 'myKey');
      }
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 8. getBags (public API) – ensure it uses internal helpers correctly       */
describe('Public API getBags (uses _getBagsByAttribute internally)', function () {
  const password = 'pwd123';
  const {key, cert} = generateKeyAndCert();
  let pfx;

  before(function () {
    const asn1Obj = pkcs12.toPkcs12Asn1(key, cert, password, {
      friendlyName: 'myKey',
      localKeyId: 'a1b2c3d4e5',
      useMac: true
    });
    pfx = pkcs12.pkcs12FromAsn1(asn1.fromDer(asn1.toDer(asn1Obj).getBytes()),
                               true,
                               password);
  });

  it('should retrieve bags by friendlyName', function () {
    const result = pfx.getBags({friendlyName: 'myKey'});
    assert.ok(result.friendlyName);
    assert.strictEqual(result.friendlyName.length, 1);
    const bag = result.friendlyName[0];
    assert.strictEqual(bag.type, pki.oids.certBag);
  });

  it('should retrieve bags by localKeyId (hex form)', function () {
    const result = pfx.getBags({localKeyIdHex: 'a1b2c3d4e5'});
    assert.ok(result.localKeyId);
    assert.strictEqual(result.localKeyId.length, 1);
    const bag = result.localKeyId[0];
    // the key bag also carries the same localKeyId
    assert.ok([pki.oids.keyBag, pki.oids.pkcs8ShroudedKeyBag].includes(bag.type));
  });

  it('should retrieve all bags of a given type when only bagType is supplied', function () {
    const result = pfx.getBags({bagType: pki.oids.certBag});
    assert.ok(result[pki.oids.certBag]);
    assert.strictEqual(result[pki.oids.certBag].length, 1);
  });
});
