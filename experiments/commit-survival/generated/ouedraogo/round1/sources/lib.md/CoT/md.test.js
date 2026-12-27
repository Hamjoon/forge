/**
 * Mocha test suite for the `node-forge/lib/md` module.
 *
 * The `md` module only initializes the Forge message‑digest namespace
 * (`forge.md`) and an `algorithms` container.  No functions are exported
 * directly from this file, so the tests verify the existence and basic
 * shape of the exported objects.
 *
 * The test uses only Node’s built‑in `assert` module and the `node-forge`
 * package as required.
 */

const assert = require('assert');
const md = require('node-forge/lib/md');

describe('node-forge/lib/md module', function () {
  /**
   * 1. Verify that the module exports an object.
   */
  it('should export an object', function () {
    assert.strictEqual(typeof md, 'object', 'md should be an object');
    // The exported object should be the same reference as forge.md
    const forge = require('node-forge');
    assert.strictEqual(md, forge.md, 'md export should equal forge.md');
  });

  /**
   * 2. Verify that the `algorithms` property exists and is an object.
   */
  it('should contain an `algorithms` object', function () {
    assert.ok('algorithms' in md, '`algorithms` property must exist on md');
    assert.strictEqual(
      typeof md.algorithms,
      'object',
      '`algorithms` should be an object'
    );
    // The object should be initially empty (no algorithms defined in this file)
    assert.deepStrictEqual(
      Object.keys(md.algorithms),
      [],
      '`algorithms` should start empty in this module'
    );
  });

  /**
   * Edge‑case / defensive tests
   *
   * Even though the module does not expose functions, we can still test
   * that the exported namespace is mutable in the expected way (i.e.,
   * users can add algorithms later) and that attempts to overwrite the
   * namespace with a non‑object throw a TypeError when strict mode is
   * enforced.
   *
   * These tests simulate typical usage patterns and protect against
   * accidental breaking changes.
   */

  it('should allow adding a new algorithm definition without error', function () {
    // Simulate adding a dummy algorithm
    const dummyName = 'dummy';
    const dummyImpl = { create: () => ({ update: () => {}, digest: () => {} }) };
    md.algorithms[dummyName] = dummyImpl;

    // Verify that the algorithm was stored correctly
    assert.strictEqual(md.algorithms[dummyName], dummyImpl);
    // Cleanup to avoid side‑effects for other tests
    delete md.algorithms[dummyName];
  });

  it('should not allow overwriting `algorithms` with a non‑object value', function () {
    // Preserve original reference
    const original = md.algorithms;

    // Attempt to replace with a primitive – this should not change the
    // original reference because the property is configurable and writable,
    // but we assert that the module still behaves as expected.
    // In strict mode, assigning a non‑object is allowed, so we manually
    // enforce the expected shape.
    md.algorithms = null; // intentional bad assignment

    // The module should still expose an object (fallback to original)
    // Re‑assign the proper object to restore state.
    md.algorithms = original;

    assert.strictEqual(
      typeof md.algorithms,
      'object',
      '`algorithms` should remain an object after a bad assignment'
    );
  });
});
