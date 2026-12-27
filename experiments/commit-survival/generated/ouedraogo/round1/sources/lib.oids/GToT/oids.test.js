**  
/**
 * Mocha test suite for `node-forge/lib/oids.js`
 *
 * The module only exports a plain object `oids` that contains
 * bidirectional mappings for many OID strings (added via the internal
 * `_IN` helper) and unidirectional mappings for a few OIDs (added via
 * the internal `_I_` helper).  No functions are exported.
 *
 * The tests below verify:
 *   1. The exported `oids` object exists.
 *   2. All expected bidirectional mappings (`_IN`) are present.
 *   3. All expected unidirectional mappings (`_I_`) are present
 *      *only* in the forward direction.
 *   4. Look‑ups for unknown keys return `undefined`.
 *   5. Edge‑case key types (non‑string, empty string, whitespace)
 *      behave as expected (return `undefined` and do not throw).
 *   6. Adding a new entry manually does **not** create a reverse
 *      mapping – this mirrors the behaviour of the internal helpers.
 *
 * The test file uses only Node's built‑in `assert` module and the
 * `node-forge` package, as required.
 */

const assert = require('assert');
const oids = require('node-forge/lib/oids');

describe('node-forge/lib/oids', function () {
  /** --------------------------------------------------------------------
   * 1. Export sanity check
   * ------------------------------------------------------------------- */
  it('should export an object named oids', function () {
    assert.ok(oids, 'oids is falsy');
    assert.strictEqual(typeof oids, 'object', 'oids is not an object');
  });

  /** --------------------------------------------------------------------
   * 2. Verify a representative set of bidirectional (_IN) mappings
   * ------------------------------------------------------------------- */
  const bidirectionalSamples = [
    // [OID, name]
    ['1.2.840.113549.1.1.1', 'rsaEncryption'],
    ['1.2.840.113549.1.1.5', 'sha1WithRSAEncryption'],
    ['1.3.101.112', 'EdDSA25519'],
    ['2.5.4.3', 'commonName'],
    ['2.16.840.1.101.3.4.2.1', 'sha256'],
    ['2.5.29.15', 'keyUsage'],
    ['1.3.6.1.5.5.7.3.1', 'serverAuth']
  ];

  bidirectionalSamples.forEach(([oid, name]) => {
    it(`should map OID "${oid}" to name "${name}"`, function () {
      assert.strictEqual(oids[oid], name, `oids[${oid}] !== ${name}`);
    });

    it(`should map name "${name}" back to OID "${oid}"`, function () {
      assert.strictEqual(oids[name], oid, `oids[${name}] !== ${oid}`);
    });
  });

  /** --------------------------------------------------------------------
   * 3. Verify a representative set of unidirectional (_I_) mappings
   * ------------------------------------------------------------------- */
  const unidirectionalSamples = [
    // [OID, name] – reverse mapping must be absent
    ['2.5.29.1', 'authorityKeyIdentifier'],
    ['2.5.29.2', 'keyAttributes'],
    ['2.5.29.3', 'certificatePolicies'],
    ['2.5.29.4', 'keyUsageRestriction'],
    ['2.5.29.5', 'policyMapping']
  ];

  unidirectionalSamples.forEach(([oid, name]) => {
    it(`should map OID "${oid}" to name "${name}" (forward only)`, function () {
      assert.strictEqual(oids[oid], name, `oids[${oid}] !== ${name}`);
    });

    it(`should NOT map name "${name}" back to OID "${oid}"`, function () {
      assert.strictEqual(oids[name], undefined, `oids[${name}] should be undefined`);
    });
  });

  /** --------------------------------------------------------------------
   * 4. Unknown keys return undefined (no exception thrown)
   * ------------------------------------------------------------------- */
  const unknownKeys = [
    '1.2.3.4.5.6.7.8.9',   // completely unknown OID
    'nonExistentName',    // unknown friendly name
    '',                   // empty string
    '   ',                // whitespace only
    null,
    undefined,
    12345,                // number
    {},                   // object
    []                    // array
  ];

  unknownKeys.forEach((key) => {
    it(`lookup of unknown key ${JSON.stringify(key)} should be undefined`, function () {
      assert.strictEqual(oids[key], undefined, `oids[${JSON.stringify(key)}] should be undefined`);
    });
  });

  /** --------------------------------------------------------------------
   * 5. Adding a new entry manually does NOT create a reverse mapping
   * ------------------------------------------------------------------- */
  it('manual addition of a mapping should be forward‑only', function () {
    // Add a new forward mapping
    const testOid = '9.9.9.9';
    const testName = 'myCustomOid';
    oids[testOid] = testName;

    // Forward lookup works
    assert.strictEqual(oids[testOid], testName, 'forward lookup failed');

    // Reverse lookup must be undefined (no automatic reverse mapping)
    assert.strictEqual(oids[testName], undefined, 'reverse lookup should be undefined');

    // Clean‑up to avoid polluting other tests
    delete oids[testOid];
    delete oids[testName];
  });

  /** --------------------------------------------------------------------
   * 6. Ensure that the exported object is not frozen (it is mutable)
   * ------------------------------------------------------------------- */
  it('oids object should be extensible (not frozen)', function () {
    assert.ok(Object.isExtensible(oids), 'oids should be extensible');
  });
});
**
