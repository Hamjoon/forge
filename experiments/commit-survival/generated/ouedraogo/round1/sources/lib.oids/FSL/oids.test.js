const assert = require('assert');
const oids = require('node-forge/lib/oids');

describe('node-forge oids module', function () {
  // Helper to test a bidirectional mapping (created via _IN)
  function itShouldMapBidirectional(id, name) {
    it(`maps OID "${id}" ⇄ name "${name}"`, function () {
      // forward: OID → name
      assert.strictEqual(oids[id], name, `oids[${id}] should be "${name}"`);
      // reverse: name → OID
      assert.strictEqual(oids[name], id, `oids[${name}] should be "${id}"`);
    });
  }

  // Helper to test a unidirectional mapping (created via _I_)
  function itShouldMapUnidirectional(id, name) {
    it(`maps OID "${id}" → name "${name}" (no reverse mapping)`, function () {
      // forward: OID → name
      assert.strictEqual(oids[id], name, `oids[${id}] should be "${name}"`);
      // reverse should be undefined
      assert.strictEqual(oids[name], undefined, `oids[${name}] should be undefined`);
    });
  }

  // ------------------------------------------------------------
  // 1. Test a representative set of bidirectional mappings (_IN)
  // ------------------------------------------------------------
  const bidirectionalSamples = [
    // algorithm OIDs
    ['1.2.840.113549.1.1.1', 'rsaEncryption'],
    ['1.2.840.113549.1.1.5', 'sha1WithRSAEncryption'],
    ['1.2.840.113549.1.1.11', 'sha256WithRSAEncryption'],
    ['1.3.101.112', 'EdDSA25519'],

    // pkcs#7 content types
    ['1.2.840.113549.1.7.1', 'data'],
    ['1.2.840.113549.1.7.6', 'encryptedData'],

    // pkcs#9 oids
    ['1.2.840.113549.1.9.1', 'emailAddress'],
    ['1.2.840.113549.1.9.5', 'signingTime'],

    // symmetric key algorithm oids
    ['2.16.840.1.101.3.4.1.2', 'aes128-CBC'],
    ['2.16.840.1.101.3.4.1.42', 'aes256-CBC'],

    // certificate issuer/subject OIDs
    ['2.5.4.3', 'commonName'],
    ['2.5.4.10', 'organizationName'],

    // X.509 extension OIDs (bidirectional ones)
    ['2.5.29.14', 'subjectKeyIdentifier'],
    ['2.5.29.15', 'keyUsage'],
    ['2.5.29.19', 'basicConstraints'],
    ['2.5.29.31', 'cRLDistributionPoints'],
    ['2.5.29.35', 'authorityKeyIdentifier'],

    // extKeyUsage purposes
    ['1.3.6.1.5.5.7.3.1', 'serverAuth'],
    ['1.3.6.1.5.5.7.3.2', 'clientAuth']
  ];

  bidirectionalSamples.forEach(([id, name]) => itShouldMapBidirectional(id, name));

  // ------------------------------------------------------------
  // 2. Test a representative set of unidirectional mappings (_I_)
  // ------------------------------------------------------------
  const unidirectionalSamples = [
    // deprecated / obsolete OIDs – only id → name
    ['2.5.29.1', 'authorityKeyIdentifier'],
    ['2.5.29.2', 'keyAttributes'],
    ['2.5.29.3', 'certificatePolicies'],
    ['2.5.29.4', 'keyUsageRestriction'],
    ['2.5.29.5', 'policyMapping'],
    ['2.5.29.6', 'subtreesConstraint'],
    ['2.5.29.7', 'subjectAltName'],
    ['2.5.29.8', 'issuerAltName'],
    ['2.5.29.9', 'subjectDirectoryAttributes'],
    ['2.5.29.10', 'basicConstraints'],
    ['2.5.29.11', 'nameConstraints'],
    ['2.5.29.12', 'policyConstraints'],
    ['2.5.29.13', 'basicConstraints'],
    ['2.5.29.16', 'privateKeyUsagePeriod'],
    ['2.5.29.20', 'cRLNumber'],
    ['2.5.29.21', 'cRLReason'],
    ['2.5.29.22', 'expirationDate'],
    ['2.5.29.23', 'instructionCode'],
    ['2.5.29.24', 'invalidityDate'],
    ['2.5.29.25', 'cRLDistributionPoints'],
    ['2.5.29.26', 'issuingDistributionPoint'],
    ['2.5.29.27', 'deltaCRLIndicator'],
    ['2.5.29.28', 'issuingDistributionPoint'],
    ['2.5.29.29', 'certificateIssuer'],
    ['2.5.29.33', 'policyMappings'],
    ['2.5.29.34', 'policyConstraints'],
    ['2.5.29.46', 'freshestCRL'],
    ['2.5.29.54', 'inhibitAnyPolicy']
  ];

  unidirectionalSamples.forEach(([id, name]) => itShouldMapUnidirectional(id, name));

  // ------------------------------------------------------------
  // 3. Special cases and edge‑cases
  // ------------------------------------------------------------
  describe('special cases & edge cases', function () {
    it('should prefer the last _IN definition for duplicate names', function () {
      // "basicConstraints" appears twice: first via _I_ (2.5.29.13) and later via _IN (2.5.29.19)
      // The reverse lookup should point to the later _IN id.
      assert.strictEqual(oids['basicConstraints'], '2.5.29.19');
      // Both IDs should map forward to the same name
      assert.strictEqual(oids['2.5.29.13'], 'basicConstraints');
      assert.strictEqual(oids['2.5.29.19'], 'basicConstraints');
    });

    it('should not expose internal helper functions', function () {
      assert.strictEqual(typeof oids._IN, 'undefined');
      assert.strictEqual(typeof oids._I_, 'undefined');
    });

    it('should return undefined for unknown OID strings', function () {
      assert.strictEqual(oids['1.2.3.4.5.6.7'], undefined);
    });

    it('should return undefined for unknown name strings', function () {
      assert.strictEqual(oids['nonExistentName'], undefined);
    });

    it('should allow adding a new bidirectional mapping at runtime', function () {
      // Simulate what _IN does manually
      const newId = '1.2.3.4.5';
      const newName = 'myCustomAlg';
      oids[newId] = newName;
      oids[newName] = newId;

      assert.strictEqual(oids[newId], newName);
      assert.strictEqual(oids[newName], newId);

      // Clean up to avoid side‑effects for other tests
      delete oids[newId];
      delete oids[newName];
    });
  });
});
