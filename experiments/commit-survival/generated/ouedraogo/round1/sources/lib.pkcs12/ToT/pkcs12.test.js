/**
 * Mocha tests for internal functions of node-forge/lib/pkcs12.js
 *
 * The internal helpers are not exported, therefore we load the source file
 * with Node's `vm` module and expose the needed functions through a temporary
 * sandbox object.
 *
 * The tests cover typical usage, edge‑cases and error handling for:
 *   - _getBagsByAttribute
 *   - _decodePkcs7Data
 *   - _decodeAuthenticatedSafe (indirectly via pkcs12FromAsn1)
 *   - _decryptSafeContents (error path)
 *   - _decodeSafeContents (indirectly via pkcs12FromAsn1)
 *   - _decodeBagAttributes
 *
 * Run with: mocha pkcs12.test.js
 */

'use strict';
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;

// ---------------------------------------------------------------------------
// Load the pkcs12 source and expose internal helpers
// ---------------------------------------------------------------------------
const pkcs12Path = require.resolve('node-forge/lib/pkcs12');
const pkcs12Src = fs.readFileSync(pkcs12Path, 'utf8');

// sandbox that will receive the internal functions
const sandbox = {
  require,
  module: {exports: {}},
  exports: {},
  forge,
  console,
  internal: {}
};

const exposeCode = `
  // ---- original source -------------------------------------------------
  ${pkcs12Src}
  // ---- expose needed internal functions ---------------------------------
  internal._getBagsByAttribute = _getBagsByAttribute;
  internal._decodePkcs7Data = _decodePkcs7Data;
  internal._decodeAuthenticatedSafe = _decodeAuthenticatedSafe;
  internal._decryptSafeContents = _decryptSafeContents;
  internal._decodeSafeContents = _decodeSafeContents;
  internal._decodeBagAttributes = _decodeBagAttributes;
`;

vm.runInNewContext(exposeCode, sandbox, {filename: pkcs12Path});

const internal = sandbox.internal;

// ---------------------------------------------------------------------------
// Helper to build a minimal PFX ASN.1 structure (no MAC) containing the
// supplied `contentInfo`.
// ---------------------------------------------------------------------------
function buildPfx(contentInfo) {
  // version = 3
  const version = asn1.create(
    asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
    asn1.integerToDer(3).getBytes()
  );

  // AuthenticatedSafe ContentInfo (the outer wrapper)
  const authSafe = asn1.create(
    asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // contentType = data
      asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OID, false,
        asn1.oidToDer(pki.oids.data).getBytes()
      ),
      // [0] EXPLICIT content
      asn1.create(
        asn1.Class.CONTEXT_SPECIFIC, 0, true, [contentInfo]
      )
    ]
  );

  // PFX = SEQUENCE { version, authSafe, macData? }
  return asn1.create(
    asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
    [version, authSafe] // macData omitted -> no MAC
  );
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node-forge pkcs12 internal helpers', function () {

  // -----------------------------------------------------------------------
  // _getBagsByAttribute
  // -----------------------------------------------------------------------
  describe('_getBagsByAttribute', function () {
    const sampleSafeContents = [
      {
        safeBags: [
          {
            type: pki.oids.keyBag,
            attributes: {
              localKeyId: [forge.util.createBuffer('aa').getBytes()],
              friendlyName: ['myKey']
            }
          },
          {
            type: pki.oids.certBag,
            attributes: {
              localKeyId: [forge.util.createBuffer('bb').getBytes()]
            }
          }
        ]
      },
      {
        safeBags: [
          {
            type: pki.oids.certBag,
            attributes: {}
          }
        ]
      }
    ];

    it('should return all bags when attrName is null', function () {
      const result = internal._getBagsByAttribute(sampleSafeContents, null, null);
      assert.strictEqual(result.length, 3);
    });

    it('should filter by bag type only', function () {
      const result = internal._getBagsByAttribute(sampleSafeContents, null, null, pki.oids.certBag);
      assert.strictEqual(result.length, 2);
      result.forEach(b => assert.strictEqual(b.type, pki.oids.certBag));
    });

    it('should filter by attribute name/value', function () {
      const result = internal._getBagsByAttribute(sampleSafeContents, 'friendlyName', 'myKey');
      assert.strictEqual(result.length, 1);
      assert.strictEqual(result[0].type, pki.oids.keyBag);
    });

    it('should return empty array when no bag matches', function () {
      const result = internal._getBagsByAttribute(sampleSafeContents, 'friendlyName', 'nonexistent');
      assert.deepStrictEqual(result, []);
    });
  });

  // -----------------------------------------------------------------------
  // _decodePkcs7Data
  // -----------------------------------------------------------------------
  describe('_decodePkcs7Data', function () {
    it('should leave a simple OCTET STRING untouched', function () {
      const raw = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
        'plain'
      );
      const decoded = internal._decodePkcs7Data(raw);
      assert.strictEqual(decoded.value, 'plain');
      assert.strictEqual(decoded.composed, false);
      assert.strictEqual(decoded.constructed, false);
    });

    it('should concatenate composed OCTET STRING chunks', function () {
      const child1 = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
        'hello '
      );
      const child2 = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
        'world'
      );
      const composed = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, true,
        [child1, child2]
      );
      const decoded = internal._decodePkcs7Data(composed);
      assert.strictEqual(decoded.value, 'hello world');
      assert.strictEqual(decoded.composed, false);
      assert.strictEqual(decoded.constructed, false);
    });
  });

  // -----------------------------------------------------------------------
  // _decodeBagAttributes
  // -----------------------------------------------------------------------
  describe('_decodeBagAttributes', function () {
    it('should decode known attributes correctly', function () {
      const localKeyIdAttr = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // attrId = localKeyId OID
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(pki.oids.localKeyId).getBytes()
          ),
          // attrValues = SET of OCTET STRING
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
              asn1.create(
                asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
                forge.util.hexToBytes('010203')
              )
            ]
          )
        ]
      );

      const friendlyNameAttr = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // attrId = friendlyName OID
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(pki.oids.friendlyName).getBytes()
          ),
          // attrValues = SET of BMPSTRING
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
              asn1.create(
                asn1.Class.UNIVERSAL, asn1.Type.BMPSTRING, false,
                'my friendly'
              )
            ]
          )
        ]
      );

      const attrs = [localKeyIdAttr, friendlyNameAttr];
      const decoded = internal._decodeBagAttributes(attrs);
      assert.deepStrictEqual(
        decoded[pki.oids.localKeyId],
        [forge.util.hexToBytes('010203')]
      );
      assert.deepStrictEqual(
        decoded[pki.oids.friendlyName],
        ['my friendly']
      );
    });

    it('should ignore unsupported OIDs', function () {
      const unknownAttr = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // attrId = some random OID not in pki.oids
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer('1.2.3.4.5').getBytes()
          ),
          // attrValues = SET of OCTET STRING
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.SET, true, [
              asn1.create(
                asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
                'ignored'
              )
            ]
          )
        ]
      );
      const decoded = internal._decodeBagAttributes([unknownAttr]);
      assert.deepStrictEqual(decoded, {});
    });

    it('should return empty object when no attributes are provided', function () {
      const decoded = internal._decodeBagAttributes(undefined);
      assert.deepStrictEqual(decoded, {});
    });
  });

  // -----------------------------------------------------------------------
  // _decodeAuthenticatedSafe & _decodeSafeContents (via pkcs12FromAsn1)
  // -----------------------------------------------------------------------
  describe('pkcs12FromAsn1 (authenticated safe decoding)', function () {
    let cert, certAsn1, certBag, safeContents, contentInfo, pfxAsn1, pfxObj;

    before(function () {
      // generate a self‑signed certificate (key pair)
      const keys = pki.rsa.generateKeyPair(512);
      cert = pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = '01';
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      const attrs = [{name: 'commonName', value: 'example.org'}];
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.sign(keys.privateKey, forge.md.sha1.create());

      // ASN.1 representation of the certificate
      certAsn1 = pki.certificateToAsn1(cert);

      // Build a CertBag (the same way as toPkcs12Asn1 does)
      const certBagAttrs = undefined; // no bag attributes for this test
      const certBag = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // bagId = certBag OID
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(pki.oids.certBag).getBytes()
          ),
          // bagValue [0] EXPLICIT
          asn1.create(
            asn1.Class.CONTEXT_SPECIFIC, 0, true, [
              // CertBag SEQUENCE
              asn1.create(
                asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
                  // certId = x509Certificate OID
                  asn1.create(
                    asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                    asn1.oidToDer(pki.oids.x509Certificate).getBytes()
                  ),
                  // certValue [0] EXPLICIT OCTET STRING
                  asn1.create(
                    asn1.Class.CONTEXT_SPECIFIC, 0, true, [
                      asn1.create(
                        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
                        asn1.toDer(certAsn1).getBytes()
                      )
                    ]
                  )
                ]
              )
            ]
          ),
          // bagAttributes (optional) – omitted
          certBagAttrs
        ]
      );

      // SafeContents = SEQUENCE OF SafeBag
      safeContents = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [certBag]
      );

      // ContentInfo wrapping the SafeContents (type data)
      const octetString = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
        asn1.toDer(safeContents).getBytes()
      );
      contentInfo = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // contentType = data OID
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(pki.oids.data).getBytes()
          ),
          // [0] EXPLICIT content = OCTET STRING
          asn1.create(
            asn1.Class.CONTEXT_SPECIFIC, 0, true, [octetString]
          )
        ]
      );

      // Build the full PFX structure (no MAC)
      pfxAsn1 = buildPfx(contentInfo);
    });

    it('should decode a simple PFX with one cert bag correctly', function () {
      // Use the exported function to parse the ASN.1 structure
      pfxObj = pkcs12.pkcs12FromAsn1(pfxAsn1, true, null);

      // Expect one SafeContents block
      assert.strictEqual(pfxObj.safeContents.length, 1);
      const safe = pfxObj.safeContents[0];
      assert.strictEqual(safe.encrypted, false);
      assert.strictEqual(safe.safeBags.length, 1);

      const bag = safe.safeBags[0];
      assert.strictEqual(bag.type, pki.oids.certBag);
      assert.ok(bag.cert, 'certificate object should be present');

      // Verify that the decoded certificate matches the original one
      assert.strictEqual(bag.cert.serialNumber, cert.serialNumber);
      assert.strictEqual(bag.cert.subject.getField('CN').value, 'example.org');
    });

    it('getBags (wrapper around _getBagsByAttribute) should find the cert by localKeyId (none) and by bagType', function () {
      // No attributes were set, so only bagType filtering works
      const result = pfxObj.getBags({bagType: pki.oids.certBag});
      assert.ok(Array.isArray(result[pki.oids.certBag]), 'result key should be bag OID');
      assert.strictEqual(result[pki.oids.certBag].length, 1);
    });
  });

  // -----------------------------------------------------------------------
  // _decryptSafeContents error handling
  // -----------------------------------------------------------------------
  describe('_decryptSafeContents (error paths)', function () {
    it('should throw when provided ASN.1 does not match EncryptedData validator', function () {
      // Create a bogus ASN.1 object (just an OCTET STRING)
      const bogus = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, 'bogus'
      );

      assert.throws(() => {
        internal._decryptSafeContents(bogus, 'anyPassword');
      }, /Cannot read EncryptedContentInfo/);
    });

    it('should throw when ContentType is not data', function () {
      // Minimal EncryptedData structure with wrong contentType
      const encryptedContentInfo = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // version (CMSVersion) = 0
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(0).getBytes()
          ),
          // encryptedContentInfo SEQUENCE
          asn1.create(
            asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
              // contentType = some unsupported OID
              asn1.create(
                asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                asn1.oidToDer('1.2.3.4.5').getBytes()
              ),
              // contentEncryptionAlgorithm (use NULL for simplicity)
              asn1.create(
                asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
                  asn1.create(
                    asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                    asn1.oidToDer(pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC']).getBytes()
                  ),
                  asn1.create(
                    asn1.Class.UNIVERSAL, asn1.Type.NULL, false, ''
                  )
                ]
              ),
              // encryptedContent [0] OCTET STRING (empty)
              asn1.create(
                asn1.Class.CONTEXT_SPECIFIC, 0, true, [
                  asn1.create(
                    asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
                    ''
                  )
                ]
              )
            ]
          )
        ]
      );

      // Wrap into the outer EncryptedData SEQUENCE
      const encryptedData = asn1.create(
        asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [encryptedContentInfo]
      );

      assert.throws(() => {
        internal._decryptSafeContents(encryptedData, 'pwd');
      }, /PKCS#12 EncryptedContentInfo ContentType is not Data/);
    });
  });
});
