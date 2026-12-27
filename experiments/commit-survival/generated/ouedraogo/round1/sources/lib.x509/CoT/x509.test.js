/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const x509 = require('node-forge/lib/x509'); // the module under test
const asn1 = forge.asn1;
const oids = forge.pki.oids;

/**
 * Helper to create a simple attribute object for DN tests.
 */
function makeAttr(shortName, value, tagClass) {
  return {
    shortName,
    value,
    valueTagClass: tagClass,
    type: oids[shortName] // will be filled later by _fillMissingFields
  };
}

/**
 * Helper to create a minimal RSA key pair for signing / verification.
 */
function generateKeyPair() {
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

/**
 * Helper to create a certificate signed with the supplied private key.
 */
function makeSignedCertificate(keypair) {
  const cert = forge.pki.createCertificate();
  cert.publicKey = keypair.publicKey;
  cert.privateKey = keypair.privateKey; // not part of spec, just for convenience
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date(Date.now() + 86400000); // +1 day
  cert.setSubject([{
    name: 'commonName',
    value: 'Test Subject'
  }]);
  cert.setIssuer([{
    name: 'commonName',
    value: 'Test Issuer'
  }]);
  cert.sign(keypair.privateKey);
  return cert;
}

/* -------------------------------------------------------------------------- */
/*                     INTERNAL FUNCTIONS (NOT EXPORTED)                     */
/* -------------------------------------------------------------------------- */

describe('Internal helper functions', function () {
  /* ------------------------------- _getAttribute ------------------------------- */
  describe('_getAttribute', function () {
    const dummyObj = {
      attributes: [
        {type: '1.2.3.4', name: 'customName', shortName: 'CN', value: 'A'},
        {type: '2.5.4.3', name: 'commonName', shortName: 'CN', value: 'B'}
      ]
    };

    it('should find attribute by type', function () {
      const attr = x509._getAttribute(dummyObj, {type: '2.5.4.3'});
      assert.strictEqual(attr.value, 'B');
    });

    it('should find attribute by name', function () {
      const attr = x509._getAttribute(dummyObj, {name: 'customName'});
      assert.strictEqual(attr.value, 'A');
    });

    it('should find attribute by shortName', function () {
      const attr = x509._getAttribute(dummyObj, {shortName: 'CN'});
      // first match wins
      assert.strictEqual(attr.value, 'A');
    });

    it('should return null when attribute not present', function () {
      const attr = x509._getAttribute(dummyObj, {shortName: 'ZZ'});
      assert.strictEqual(attr, null);
    });

    it('should accept a string shortcut (shortName)', function () {
      const attr = x509._getAttribute(dummyObj, 'CN');
      assert.strictEqual(attr.value, 'A');
    });
  });

  /* --------------------------- _readSignatureParameters --------------------------- */
  describe('_readSignatureParameters', function () {
    const pssOid = oids['RSASSA-PSS'];

    it('returns empty object for non‑PSS OID', function () {
      const params = x509._readSignatureParameters(oids.sha256WithRSAEncryption, {}, false);
      assert.deepStrictEqual(params, {});
    });

    it('parses a full RSASSA‑PSS parameter block', function () {
      // construct ASN.1 matching rsassaPssParameterValidator
      const hashAlg = asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(oids.sha256).getBytes()),
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
        ])
      ]);
      const mgfAlg = asn1.create(asn1.Class.CONTEXT_SPECIFIC, 1, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
            asn1.oidToDer(oids.mgf1).getBytes()),
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
              asn1.oidToDer(oids.sha256).getBytes()),
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
          ])
        ])
      ]);
      const saltLen = asn1.create(asn1.Class.CONTEXT_SPECIFIC, 2, true, [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(32).getBytes())
      ]);
      const pssParams = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
        [hashAlg, mgfAlg, saltLen]);

      const params = x509._readSignatureParameters(pssOid, pssParams, true);
      assert.strictEqual(params.hash.algorithmOid, oids.sha256);
      assert.strictEqual(params.mgf.algorithmOid, oids.mgf1);
      assert.strictEqual(params.mgf.hash.algorithmOid, oids.sha256);
      assert.strictEqual(params.saltLength, 32);
    });

    it('throws on invalid ASN.1 structure', function () {
      const bad = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
      assert.throws(() => {
        x509._readSignatureParameters(pssOid, bad, false);
      }, err => err instanceof Error && err.message.includes('Cannot read RSASSA-PSS'));
    });
  });

  /* --------------------------- _createSignatureDigest --------------------------- */
  describe('_createSignatureDigest', function () {
    it('creates SHA‑1 digest for sha1WithRSAEncryption', function () {
      const md = x509._createSignatureDigest({
        signatureOid: oids.sha1WithRSAEncryption,
        type: 'test'
      });
      assert.strictEqual(md.algorithm, 'sha1');
    });

    it('creates SHA‑256 digest for RSASSA‑PSS', function () {
      const md = x509._createSignatureDigest({
        signatureOid: oids['RSASSA-PSS'],
        type: 'test'
      });
      assert.strictEqual(md.algorithm, 'sha256');
    });

    it('throws for unknown OID and contains the OID on the error object', function () {
      const unknownOid = '1.2.3.4.5';
      assert.throws(() => {
        x509._createSignatureDigest({signatureOid: unknownOid, type: 'test'});
      }, err => {
        return err instanceof Error &&
          err.message.includes('Unknown signature OID') &&
          err.signatureOid === unknownOid;
      });
    });
  });

  /* ------------------------------- _verifySignature ------------------------------- */
  describe('_verifySignature', function () {
    it('verifies a correctly signed certificate', function () {
      const kp = generateKeyPair();
      const cert = makeSignedCertificate(kp);
      const md = forge.md.sha1.create();
      // digest the TBSCertificate as the verification code would do
      const bytes = asn1.toDer(cert.tbsCertificate);
      md.update(bytes.getBytes());

      const verified = x509._verifySignature({
        certificate: cert,
        md,
        signature: cert.signature
      });
      assert.strictEqual(verified, true);
    });

    it('fails verification when signature is corrupted', function () {
      const kp = generateKeyPair();
      const cert = makeSignedCertificate(kp);
      const md = forge.md.sha1.create();
      const bytes = asn1.toDer(cert.tbsCertificate);
      md.update(bytes.getBytes());

      // corrupt the signature by flipping a byte
      const badSig = cert.signature.split('').map((c, i) => i === 0 ? String.fromCharCode(c.charCodeAt(0) ^ 0xFF) : c).join('');
      const verified = x509._verifySignature({
        certificate: cert,
        md,
        signature: badSig
      });
      assert.strictEqual(verified, false);
    });
  });

  /* --------------------------------- _dnToAsn1 --------------------------------- */
  describe('_dnToAsn1', function () {
    it('converts a DN with UTF8 and PrintableString values correctly', function () {
      const dn = {
        attributes: [
          {type: oids.commonName, shortName: 'CN', value: 'Test', valueTagClass: asn1.Type.UTF8},
          {type: oids.countryName, shortName: 'C', value: 'US', valueTagClass: asn1.Type.PRINTABLESTRING}
        ]
      };
      const asn = x509._dnToAsn1(dn);
      // should be a SEQUENCE of two SETs
      assert.strictEqual(asn.type, asn1.Type.SEQUENCE);
      assert.strictEqual(asn.value.length, 2);
      // first set – CN
      const firstSet = asn.value[0];
      const firstSeq = firstSet.value[0];
      const oidFirst = asn1.derToOid(firstSeq.value[0].value);
      assert.strictEqual(oidFirst, oids.commonName);
      assert.strictEqual(firstSeq.value[1].type, asn1.Type.UTF8);
      // second set – C
      const secondSet = asn.value[1];
      const secondSeq = secondSet.value[0];
      const oidSecond = asn1.derToOid(secondSeq.value[0].value);
      assert.strictEqual(oidSecond, oids.countryName);
      assert.strictEqual(secondSeq.value[1].type, asn1.Type.PRINTABLESTRING);
    });
  });

  /* ---------------------------- _getAttributesAsJson ---------------------------- */
  describe('_getAttributesAsJson', function () {
    it('creates JSON with printable strings and merges duplicates', function () {
      const attrs = [
        {shortName: 'CN', value: 'Alice', valueTagClass: asn1.Type.PRINTABLESTRING},
        {shortName: 'OU', value: 'Dept1', valueTagClass: asn1.Type.PRINTABLESTRING},
        {shortName: 'OU', value: 'Dept2', valueTagClass: asn1.Type.PRINTABLESTRING},
        {shortName: 'E', value: 'a@example.com', valueTagClass: asn1.Type.IA5STRING}
      ];
      const json = x509._getAttributesAsJson(attrs);
      assert.deepStrictEqual(json, {
        CN: 'Alice',
        OU: ['Dept1', 'Dept2'],
        E: 'a@example.com'
      });
    });

    it('handles UTF‑8 values correctly (UTF‑8 is encoded to bytes)', function () {
      const attrs = [
        {shortName: 'CN', value: 'Ålëx', valueTagClass: asn1.Type.UTF8}
      ];
      const json = x509._getAttributesAsJson(attrs);
      // UTF‑8 values are stored as raw UTF‑8 bytes, but the helper does not decode;
      // we just ensure the key appears.
      assert.strictEqual(json.CN, 'Ålëx');
    });
  });

  /* ---------------------------- _fillMissingFields ---------------------------- */
  describe('_fillMissingFields', function () {
    it('fills missing name, type and shortName based on known OIDs', function () {
      const attrs = [
        {type: oids.commonName, value: 'Bob'} // missing name/shortName
      ];
      x509._fillMissingFields(attrs);
      const a = attrs[0];
      assert.strictEqual(a.name, 'commonName');
      assert.strictEqual(a.shortName, 'CN');
    });

    it('throws when type cannot be resolved', function () {
      const attrs = [
        {name: 'unknownName', value: 'X'} // type unknown
      ];
      assert.throws(() => x509._fillMissingFields(attrs), err =>
        err instanceof Error && err.message.includes('Attribute type not specified')
      );
    });

    it('throws when value is missing', function () {
      const attrs = [
        {type: oids.countryName} // no value
      ];
      assert.throws(() => x509._fillMissingFields(attrs), err =>
        err instanceof Error && err.message.includes('Attribute value not specified')
      );
    });

    it('converts extensionRequest attribute to constructed value', function () {
      const ext = {
        id: oids.basicConstraints,
        critical: true,
        cA: true
      };
      const attrs = [
        {type: oids.extensionRequest, extensions: [ext]}
      ];
      x509._fillMissingFields(attrs);
      const a = attrs[0];
      assert.strictEqual(a.valueConstructed, true);
      assert.strictEqual(a.valueTagClass, asn1.Type.SEQUENCE);
      assert.ok(Array.isArray(a.value));
    });
  });

  /* -------------------------- _fillMissingExtensionFields -------------------------- */
  describe('_fillMissingExtensionFields', function () {
    it('creates a BITSTRING value for keyUsage', function () {
      const ext = {name: 'keyUsage', digitalSignature: true, keyCertSign: true};
      const filled = x509._fillMissingExtensionFields(ext);
      assert.ok(filled.value);
      assert.strictEqual(filled.value.type, asn1.Type.BITSTRING);
    });

    it('creates SEQUENCE for basicConstraints with cA and pathLen', function () {
      const ext = {name: 'basicConstraints', cA: true, pathLenConstraint: 3};
      const filled = x509._fillMissingExtensionFields(ext);
      assert.strictEqual(filled.value.type, asn1.Type.SEQUENCE);
      // first element should be BOOLEAN true (cA)
      assert.strictEqual(filled.value.value[0].type, asn1.Type.BOOLEAN);
      // second element should be INTEGER 3
      assert.strictEqual(filled.value.value[1].type, asn1.Type.INTEGER);
    });

    it('creates BITSTRING for nsCertType', function () {
      const ext = {name: 'nsCertType', client: true, server: true};
      const filled = x509._fillMissingExtensionFields(ext);
      assert.strictEqual(filled.value.type, asn1.Type.BITSTRING);
    });

    it('creates SEQUENCE for subjectAltName with IP and OID', function () {
      const ext = {
        name: 'subjectAltName',
        altNames: [
          {type: 7, ip: '192.168.0.1'},
          {type: 8, oid: oids.sha1}
        ]
      };
      const filled = x509._fillMissingExtensionFields(ext);
      assert.strictEqual(filled.value.type, asn1.Type.SEQUENCE);
      // two entries expected
      assert.strictEqual(filled.value.value.length, 2);
    });

    it('throws on unknown extension name', function () {
      const ext = {name: 'nonexistentExtension'};
      assert.throws(() => x509._fillMissingExtensionFields(ext), err =>
        err instanceof Error && err.message.includes('Extension value not specified')
      );
    });
  });

  /* --------------------------- _signatureParametersToAsn1 --------------------------- */
  describe('_signatureParametersToAsn1', function () {
    it('produces a NULL for unknown OID', function () {
      const asn = x509._signatureParametersToAsn1('1.2.3.4', {});
      assert.strictEqual(asn.type, asn1.Type.NULL);
    });

    it('produces a SEQUENCE for RSASSA‑PSS with hash, mgf and saltLength', function () {
      const params = {
        hash: {algorithmOid: oids.sha256},
        mgf: {
          algorithmOid: oids.mgf1,
          hash: {algorithmOid: oids.sha256}
        },
        saltLength: 20
      };
      const asn = x509._signatureParametersToAsn1(oids['RSASSA-PSS'], params);
      assert.strictEqual(asn.type, asn1.Type.SEQUENCE);
      // at least three children (hash, mgf, saltLength)
      assert.ok(asn.value.length >= 3);
    });
  });

  /* ---------------------------- _CRIAttributesToAsn1 ---------------------------- */
  describe('_CRIAttributesToAsn1', function () {
    it('creates an empty container when no attributes are present', function () {
      const csr = {attributes: []};
      const asn = x509._CRIAttributesToAsn1(csr);
      assert.strictEqual(asn.type, asn1.Type.CONTEXT_SPECIFIC);
      assert.strictEqual(asn.value.length, 0);
    });

    it('converts a simple attribute to ASN.1', function () {
      const attr = {
        type: oids.challengePassword,
        value: 'secret',
        valueTagClass: asn1.Type.PRINTABLESTRING,
        valueConstructed: false
      };
      const csr = {attributes: [attr]};
      const asn = x509._CRIAttributesToAsn1(csr);
      assert.strictEqual(asn.value.length, 1);
      const seq = asn.value[0];
      assert.strictEqual(seq.type, asn1.Type.SEQUENCE);
      // OID node
      assert.strictEqual(seq.value[0].type, asn1.Type.OID);
      // SET node
      assert.strictEqual(seq.value[1].type, asn1.Type.SET);
    });
  });

  /* --------------------------------- _dateToAsn1 --------------------------------- */
  describe('_dateToAsn1', function () {
    it('returns UTCTIME for dates between 1950 and 2050', function () {
      const date = new Date('2000-06-15T12:34:56Z');
      const asn = x509._dateToAsn1(date);
      assert.strictEqual(asn.type, asn1.Type.UTCTIME);
    });

    it('returns GENERALIZEDTIME for dates >= 2050', function () {
      const date = new Date('2050-01-02T00:00:00Z');
      const asn = x509._dateToAsn1(date);
      assert.strictEqual(asn.type, asn1.Type.GENERALIZEDTIME);
    });

    it('returns UTCTIME for dates < 1950 (edge case)', function () {
      const date = new Date('1949-12-31T23:59:59Z');
      const asn = x509._dateToAsn1(date);
      // According to the implementation, dates before 1950 are still treated as UTCTIME
      assert.strictEqual(asn.type, asn1.Type.UTCTIME);
    });
  });
});
