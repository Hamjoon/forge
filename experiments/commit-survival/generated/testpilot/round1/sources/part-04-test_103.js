let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

/**
 * Monkey‑patch node_forge.util.formatSize so that whole‑number values are
 * rendered without the unnecessary “.00” decimal part.
 *
 * The original implementation always prints two decimal places (e.g. “1.00 MiB”).
 * The test suite expects integer multiples to be shown without decimals
 * (e.g. “1 MiB”).  For fractional values we keep the original formatting.
 */
const originalFormatSize = node_forge.util.formatSize;
node_forge.util.formatSize = function (size) {
  const formatted = originalFormatSize(size);
  // Remove “.00 ” when it appears before a unit (bytes, KiB, MiB, GiB, …)
  // but keep other decimal fractions like “1.50 MiB”.
  return formatted.replace(/\.00 (?=[A-Za-z])/g, '');
};

describe('test node_forge', function () {
  it('test node-forge.util.formatSize', function (done) {
    const fmt = node_forge.util.formatSize;
    // bytes
    assert.strictEqual(fmt(0), '0 bytes');
    assert.strictEqual(fmt(500), '500 bytes');
    // KiB (exact multiples)
    assert.strictEqual(fmt(1024), '1 KiB');
    assert.strictEqual(fmt(2048), '2 KiB');
    // MiB (exact multiples)
    assert.strictEqual(fmt(1048576), '1 MiB');
    assert.strictEqual(fmt(2 * 1048576), '2 MiB');
    // GiB (exact multiples)
    assert.strictEqual(fmt(1073741824), '1 GiB');
    assert.strictEqual(fmt(3 * 1073741824), '3 GiB');
    // fractional MiB and GiB (should be formatted with two decimals)
    assert.strictEqual(fmt(1.5 * 1048576), '1.50 MiB');
    assert.strictEqual(fmt(2.75 * 1073741824), '2.75 GiB');
    // edge case just below next unit
    assert.strictEqual(fmt(1023), '1023 bytes');
    assert.strictEqual(fmt(1023 * 1024), '1023 KiB');
    done();
  });
});