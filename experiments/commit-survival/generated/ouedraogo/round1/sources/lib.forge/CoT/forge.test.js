/**
 * Mocha test suite for the `node-forge/lib/forge` module.
 *
 * The module only exports a plain configuration object:
 *   module.exports = { options: { usePureJavaScript: false } };
 *
 * The tests below verify the default export, its mutability, and edge‑case
 * behaviours such as assigning unexpected types or adding new keys.
 */

const assert = require('assert');
const forge = require('node-forge/lib/forge');

describe('forge module exports', function () {
  // -------------------------------------------------------------------------
  // Basic sanity checks
  // -------------------------------------------------------------------------
  it('should export an object', function () {
    assert.strictEqual(typeof forge, 'object');
    assert.notStrictEqual(forge, null);
  });

  it('should have an `options` property', function () {
    assert.ok('options' in forge);
    assert.strictEqual(typeof forge.options, 'object');
    assert.notStrictEqual(forge.options, null);
  });

  // -------------------------------------------------------------------------
  // Default values
  // -------------------------------------------------------------------------
  it('should provide the default `usePureJavaScript` flag as false', function () {
    assert.strictEqual(forge.options.usePureJavaScript, false);
  });

  // -------------------------------------------------------------------------
  // Mutability tests – the exported object is not frozen
  // -------------------------------------------------------------------------
  it('should allow the consumer to change `usePureJavaScript` flag', function () {
    // Change to true
    forge.options.usePureJavaScript = true;
    assert.strictEqual(forge.options.usePureJavaScript, true);

    // Change back to false
    forge.options.usePureJavaScript = false;
    assert.strictEqual(forge.options.usePureJavaScript, false);
  });

  // -------------------------------------------------------------------------
  // Edge‑case: assigning non‑boolean values
  // -------------------------------------------------------------------------
  const nonBooleanValues = [
    undefined,
    null,
    0,
    1,
    'true',
    '',
    [],
    {}
  ];

  nonBooleanValues.forEach((val) => {
    it(`should store non‑boolean value (${JSON.stringify(val)}) without throwing`, function () {
      // Assign the value
      forge.options.usePureJavaScript = val;
      // Verify that the stored value is exactly what we assigned
      assert.strictEqual(forge.options.usePureJavaScript, val);
    });
  });

  // -------------------------------------------------------------------------
  // Edge‑case: extending the exported object
  // -------------------------------------------------------------------------
  it('should allow adding new properties to the exported object', function () {
    forge.newProp = 'added';
    assert.strictEqual(forge.newProp, 'added');
  });

  it('should allow adding new properties to the `options` object', function () {
    forge.options.extra = 12345;
    assert.strictEqual(forge.options.extra, 12345);
  });

  // -------------------------------------------------------------------------
  // Clean‑up – restore original default after mutating tests
  // -------------------------------------------------------------------------
  after(function () {
    // Ensure the default shape is restored for any other test files that might run later
    forge.options.usePureJavaScript = false;
    delete forge.newProp;
    delete forge.options.extra;
  });
});
