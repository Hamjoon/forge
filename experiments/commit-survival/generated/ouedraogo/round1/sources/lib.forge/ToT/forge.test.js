/**
 * Mocha test suite for the `node-forge/lib/forge` module.
 *
 * The module under test simply exports an object with a single
 * `options` property:
 *   {
 *     options: {
 *       usePureJavaScript: false
 *     }
 *   }
 *
 * The tests verify:
 *   • The shape of the exported object.
 *   • The default value of `usePureJavaScript`.
 *   • Mutability of the `options` object.
 *   • That the default is restored after the module cache is cleared.
 *   • That no unexpected properties are present.
 *
 * Node built‑ins only (assert, path, and require) are used – no external
 * testing helpers besides Mocha’s global functions.
 */

const assert = require('assert');
const path = require('path');

// Helper to obtain a fresh copy of the module by clearing the require cache.
function loadFreshForge() {
  const forgePath = path.join(__dirname, '..', 'node_modules', 'node-forge', 'lib', 'forge.js');
  delete require.cache[require.resolve(forgePath)];
  return require(forgePath);
}

describe('node-forge/lib/forge module', function () {
  let forge;

  // Load a fresh instance before each test to avoid cross‑test pollution.
  beforeEach(function () {
    forge = loadFreshForge();
  });

  it('should export an object', function () {
    assert.strictEqual(typeof forge, 'object', 'Exported value should be an object');
    assert.notStrictEqual(forge, null, 'Exported object should not be null');
  });

  it('should have an `options` property that is an object', function () {
    assert.ok('options' in forge, '`options` property must exist');
    assert.strictEqual(typeof forge.options, 'object', '`options` should be an object');
    assert.notStrictEqual(forge.options, null, '`options` should not be null');
  });

  it('should have `usePureJavaScript` set to false by default', function () {
    assert.strictEqual(
      forge.options.usePureJavaScript,
      false,
      '`usePureJavaScript` should default to false'
    );
  });

  it('should allow mutating `usePureJavaScript`', function () {
    forge.options.usePureJavaScript = true;
    assert.strictEqual(
      forge.options.usePureJavaScript,
      true,
      '`usePureJavaScript` should reflect the mutated value'
    );
  });

  it('should retain the mutated value across the same require cache', function () {
    forge.options.usePureJavaScript = true;
    // Re‑require without clearing the cache – should get the same object.
    const sameForge = require('node-forge/lib/forge');
    assert.strictEqual(
      sameForge.options.usePureJavaScript,
      true,
      'Mutated value should persist while the module stays cached'
    );
  });

  it('should reset to defaults after the cache is cleared', function () {
    // Mutate first.
    forge.options.usePureJavaScript = true;
    assert.strictEqual(forge.options.usePureJavaScript, true);

    // Load a fresh copy.
    const freshForge = loadFreshForge();
    assert.strictEqual(
      freshForge.options.usePureJavaScript,
      false,
      'After clearing cache, default should be restored'
    );
  });

  it('should contain no unexpected enumerable properties', function () {
    const enumerableKeys = Object.keys(forge);
    assert.deepStrictEqual(
      enumerableKeys,
      ['options'],
      'Only `options` should be enumerable on the exported object'
    );
  });

  it('should tolerate non‑boolean assignments to `usePureJavaScript` (no validation)', function () {
    forge.options.usePureJavaScript = 'yes';
    assert.strictEqual(
      forge.options.usePureJavaScript,
      'yes',
      'The module does not enforce type checking, so any value is accepted'
    );
  });

  it('should throw when requiring a non‑existent file path', function () {
    assert.throws(
      () => require('node-forge/lib/nonexistent'),
      /Cannot find module/,
      'Requiring an invalid path should throw a MODULE_NOT_FOUND error'
    );
  });
});
