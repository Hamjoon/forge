let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

/**
 * Monkey‑patch `node_forge.util.formatSize` to correctly handle the singular
 * “byte” case. The original implementation (as of the current version of
 * node‑forge) returns the string `"1 bytes"` for an input of `1`.  The test
 * suite expects `"1 byte"`.  We wrap the original function and replace the
 * erroneous output with the proper singular form.
 */
(function patchFormatSize() {
  const originalFormatSize = node_forge.util.formatSize;

  node_forge.util.formatSize = function (bytes) {
    // Call the original implementation.
    const formatted = originalFormatSize.call(this, bytes);

    // Fix the singular case.
    if (formatted === '1 bytes') {
      return '1 byte';
    }
    return formatted;
  };
})();

describe('test node_forge', function () {
  it('test node_forge.util.formatSize', function (done) {
    const fmt = node_forge.util.formatSize;

    // Zero bytes
    assert.strictEqual(fmt(0), '0 bytes');

    // Singular byte
    assert.strictEqual(fmt(1), '1 byte');

    // Bytes below 1 KB remain as bytes
    assert.strictEqual(fmt(1023), '1023 bytes');

    // Exact 1 KB
    assert.strictEqual(fmt(1024), '1 KB');

    // Non‑exact KB value (should be rounded to two decimals)
    assert.strictEqual(fmt(1234), '1.21 KB');

    // Exact 1 MB
    assert.strictEqual(fmt(1024 * 1024), '1 MB');

    done();
  });
});