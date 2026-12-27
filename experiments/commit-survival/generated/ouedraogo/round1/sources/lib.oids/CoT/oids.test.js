/**
 * Mocha test suite for the `node-forge/lib/oids` module.
 *
 * The module does not export functions; it only exports an object that
 * contains OID ↔ name mappings populated via internal helpers `_IN` and `_I_`.
 *
 * The tests verify:
 *   – existence and type of the exported object
 *   – correct bidirectional mappings for `_IN` entries
 *   – correct unidirectional mappings for `_I_` entries
 *   – handling of duplicate/overwritten names (e.g., basicConstraints)
 *   – graceful handling of unknown look‑ups
 */

const assert = require('assert');
const oids = require('node-forge/lib/oids'); // the exported mapping object

describe('node-forge/lib/oids', function () {
  /*** 1. Exported object sanity ***/
  it('should export an object', function () {
    assert.ok(oids);
    assert.strictEqual(typeof oids, 'object');
    // The object should not be null and should have many properties
    assert.ok(Object.keys(oids).length > 0);
  });

  /*** 2. Bidirectional mappings created via _IN ***/
  const bidirectionalSamples = [
    { oid: '1.2.840.113549.1.1.1', name: 'rsaEncryption' },
    { oid: '1.2.840.113549.1.1.5', name: 'sha1WithRSAEncryption' },
    { oid: '2.16.840.1.101.3.4.2.1', name: 'sha256' },
    { oid: '1.3.101.112', name: 'EdDSA25519' },
    { oid: '1.2.840.113549.1.7.1', name: 'data' }
  ];

  bidirectionalSamples.forEach(pair => {
    it(`should map OID "${pair.oid}" to name "${pair.name}" (forward)`, function () {
      assert.strictEqual(oids[pair.oid], pair.name);
    });

    it(`should map name "${pair.name}" back to OID "${pair.oid}" (reverse)`, function () {
      assert.strictEqual(oids[pair.name], pair.oid);
    });
  });

  /*** 3. Unidirectional mappings created via _I_ ***/
  const unidirectionalSamples = [
    { oid: '2.5.29.1', name: 'authorityKeyIdentifier' },
    { oid: '2.5.29.2', name: 'keyAttributes' },
    { oid: '2.5.29.3', name: 'certificatePolicies' },
    { oid: '2.5.29.4', name: 'keyUsageRestriction' }
  ];

  unidirectionalSamples.forEach(pair => {
    it(`should map OID "${pair.oid}" to name "${pair.name}" (forward only)`, function () {
      assert.strictEqual(oids[pair.oid], pair.name);
    });

    it(`should NOT map name "${pair.name}" back to an OID (reverse undefined)`, function () {
      assert.strictEqual(oids[pair.name], undefined);
    });
  });

  /*** 4. Collision / overwrite handling (basicConstraints) ***/
  it('should keep forward mapping for the older _I_ entry (2.5.29.13)', function () {
    assert.strictEqual(oids['2.5.29.13'], 'basicConstraints');
  });

  it('should NOT have a reverse mapping for the older _I_ entry (basicConstraints → 2.5.29.13)', function () {
    // The later _IN entry overwrites the reverse mapping with the newer OID.
    // Therefore the reverse lookup should resolve to the newer OID (2.5.84.19)
    assert.notStrictEqual(oids['basicConstraints'], '2.5.29.13');
  });

  it('should map the later _IN entry (2.5.29.19) bidirectionally', function () {
    assert.strictEqual(oids['2.5.29.19'], 'basicConstraints');
    assert.strictEqual(oids['basicConstraints'], '2.5.29.19');
  });

  /*** 5. Edge‑case look‑ups ***/
  it('should return undefined for an unknown OID', function () {
    assert.strictEqual(oids['9.9.9.9.9'], undefined);
  });

  it('should return undefined for an unknown name', function () {
    assert.strictEqual(oids['nonExistentName'], undefined);
  });

  /*** 6. Ensure the mapping object is mutable (sanity, not a functional requirement) ***/
  it('should allow adding a new mapping at runtime', function () {
    const testOid = '1.2.3.4.5.6.7';
    const testName = 'testMapping';
    // Ensure the test keys are not already present
    assert.strictEqual(oids[testOid], undefined);
    assert.strictEqual(oids[testName], undefined);

    // Add mapping manually (simulating what _IN would have done)
    oids[testOid] = testName;
    oids[testName] = testOid;

    // Verify they are now present
    assert.strictEqual(oids[testOid], testName);
    assert.strictEqual(oids[testName], testOid);
  });
});
