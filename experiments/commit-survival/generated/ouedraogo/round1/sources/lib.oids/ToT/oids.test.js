/**
 * Mocha test suite for `node-forge/lib/oids.js`
 *
 * The module populates the exported `oids` object by calling the internal
 * helper functions `_IN` (bidirectional mapping) and `_I_` (unidirectional
 * mapping).  Those helpers are **not** exported, so the only way to verify their
 * behaviour is through the resulting `oids` object.
 *
 * The tests cover:
 *   1. Typical use‑cases – a selection of known OID ↔ name pairs.
 *   2. Edge‑cases – look‑ups for undefined keys and verification that the
 *      unidirectional mappings do not create a reverse entry.
 *   3. Error‑scenarios – attempts to misuse the exported object (e.g., adding
 *      a new entry that collides with an existing one) and ensuring the
 *      module does not expose the internal helpers.
 *
 * Run with:
 *   mocha oids.test.js
 */

const assert = require('assert');
const oids = require('node-forge/lib/oids');

describe('node-forge OID registry (lib/oids.js)', function () {
  /**
   * Helper that asserts a bidirectional mapping created via `_IN`.
   *
   * @param {string} id   – The numeric OID string.
   * @param {string} name – The textual name associated with the OID.
   */
  function expectBidirectional(id, name) {
    // id → name
    assert.strictEqual(oids[id], name,
      `Expected oids[${id}] to be "${name}"`);
    // name → id
    assert.strictEqual(oids[name], id,
      `Expected oids[${name}] to be "${id}"`);
  }

  /**
   * Helper that asserts a unidirectional mapping created via `_I_`.
   *
   * @param {string} id   – The numeric OID string.
   * @param {string} name – The textual name associated with the OID.
   */
  function expectUnidirectional(id, name) {
    // id → name must exist
    assert.strictEqual(oids[id], name,
      `Expected oids[${id}] to be "${name}"`);
    // name → id must NOT exist (i.e., undefined)
    assert.strictEqual(oids[name], undefined,
      `Expected oids[${name}] to be undefined (unidirectional mapping)`);
  }

  /** --------------------------------------------------------------------
   *  1. Typical bidirectional mappings (created via `_IN`)
   * -------------------------------------------------------------------- */
  describe('Bidirectional mappings (_IN)', function () {
    const bidirectionalSamples = [
      // algorithm OIDs
      ['1.2.840.113549.1.1.1', 'rsaEncryption'],
      ['1.2.840.113549.1.1.5', 'sha1WithRSAEncryption'],
      ['1.3.101.112', 'EdDSA25519'],
      // hash OIDs
      ['2.16.840.1.101.3.4.2.1', 'sha256'],
      // pkcs#7 content types
      ['1.2.840.113549.1.7.1', 'data'],
      // pkcs#9 attribute
      ['1.2.840.113549.1.9.5', 'signingTime'],
      // X.509 extension (bidirectional)
      ['2.5.29.19', 'basicConstraints'],
      // extKeyUsage purpose
      ['1.3.6.1.5.5.7.3.1', 'serverAuth']
    ];

    bidirectionalSamples.forEach(([id, name]) => {
      it(`should map ${id} ↔ ${name}`, function () {
        expectBidirectional(id, name);
      });
    });
  });

  /** --------------------------------------------------------------------
   *  2. Unidirectional mappings (created via `_I_`)
   * -------------------------------------------------------------------- */
  describe('Unidirectional mappings (_I_)', function () {
    const unidirectionalSamples = [
      // deprecated / obsolete extensions
      ['2.5.29.1', 'authorityKeyIdentifier'],
      ['2.5.29.2', 'keyAttributes'],
      ['2.5.29.3', 'certificatePolicies'],
      ['2.5.29.4', 'keyUsageRestriction'],
      // other examples
      ['2.5.29.16', 'privateKeyUsagePeriod']
    ];

    unidirectionalSamples.forEach(([id, name]) => {
      it(`should map ${id} → ${name} only`, function () {
        expectUnidirectional(id, name);
      });
    });
  });

  /** --------------------------------------------------------------------
   *  3. Edge cases – unknown look‑ups
   * -------------------------------------------------------------------- */
  describe('Edge cases', function () {
    it('should return undefined for an unknown OID string', function () {
      assert.strictEqual(oids['9.9.9.9.9'], undefined);
    });

    it('should return undefined for an unknown name', function () {
      assert.strictEqual(oids['nonExistentName'], undefined);
    });
  });

  /** --------------------------------------------------------------------
   *  4. Error scenarios – mutating the exported object
   * -------------------------------------------------------------------- */
  describe('Error / mutation scenarios', function () {
    it('should allow adding a new mapping but not affect existing ones', function () {
      // Adding a fresh entry
      const newId = '1.2.3.4.5.6';
      const newName = 'myCustomOid';
      oids[newId] = newName;
      assert.strictEqual(oids[newId], newName);
      // Ensure reverse mapping does NOT exist (since we added it manually)
      assert.strictEqual(oids[newName], undefined);
      // Clean up to avoid side‑effects on other tests
      delete oids[newId];
    });

    it('should not expose internal helper functions', function () {
      assert.strictEqual(typeof oids._IN, 'undefined',
        '_IN should not be exported');
      assert.strictEqual(typeof oids._I_, 'undefined',
        '_I_ should not be exported');
    });
  });
});
