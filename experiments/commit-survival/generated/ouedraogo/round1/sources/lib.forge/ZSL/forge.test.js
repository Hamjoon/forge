/**
 * forge.test.js
 *
 * Comprehensive Mocha tests for the `node-forge/lib/forge` module.
 *
 * The module under test is extremely small – it only exports an `options`
 * object with a single property `usePureJavaScript`.  The tests below verify
 * the shape of the export, the default values, mutability, and Node's module
 * caching behavior.
 *
 * Run with:
 *   mocha forge.test.js
 */

'use strict';

// Built‑in assertion library
const assert = require('assert');

// The module under test
const forge = require('node-forge/lib/forge');

describe('node-forge/lib/forge module', function () {
  it('should export an object', function () {
    assert.strictEqual(typeof forge, 'object', 'Exported value must be an object');
    // The export should not be null
    assert.notStrictEqual(forge, null, 'Exported object must not be null');
  });

  it('should have an `options` property that is an object', function () {
    assert.ok('options' in forge, '`options` property must exist on the export');
    assert.strictEqual(
      typeof forge.options,
      'object',
      '`options` must be an object'
    );
    assert.notStrictEqual(
      forge.options,
      null,
      '`options` must not be null'
    );
  });

  it('should expose the default `usePureJavaScript` flag as false', function () {
    // The default defined in the source is `false`
    assert.strictEqual(
      forge.options.usePureJavaScript,
      false,
      '`usePureJavaScript` should default to false'
    );
  });

  it('should allow the `usePureJavaScript` flag to be changed at runtime', function () {
    // Toggle the flag
    forge.options.usePureJavaScript = true;
    assert.strictEqual(
      forge.options.usePureJavaScript,
      true,
      'Flag should be mutable and reflect the new value'
    );

    // Reset to original value for isolation of other tests
    forge.options.usePureJavaScript = false;
    assert.strictEqual(
      forge.options.usePureJavaScript,
      false,
      'Flag should be reset back to false'
    );
  });

  it('should retain changes across subsequent require calls (module caching)', function () {
    // Change the flag before re‑requiring
    forge.options.usePureJavaScript = true;

    // Re‑require the same module path – Node caches modules, so we should get the same instance
    const forgeAgain = require('node-forge/lib/forge');

    // The two references must be strictly equal (identical object)
    assert.strictEqual(
      forge,
      forgeAgain,
      'Both require calls should return the exact same object reference'
    );

    // The mutated flag must be visible through the new reference as well
    assert.strictEqual(
      forgeAgain.options.usePureJavaScript,
      true,
      'Mutated flag should be visible through the cached module'
    );

    // Clean up: restore default for any subsequent test runs
    forge.options.usePureJavaScript = false;
  });

  it('should not expose any unexpected enumerable properties', function () {
    const exportedKeys = Object.keys(forge);
    // At this point the only top‑level enumerable key should be `options`
    assert.deepStrictEqual(
      exportedKeys,
      ['options'],
      'Exported module should only have `options` as its enumerable property'
    );
  });
});
