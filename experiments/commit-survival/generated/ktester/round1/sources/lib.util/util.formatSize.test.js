const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that formats a number using node-forge's formatNumber
 * but ensures a dot is used as the decimal separator (the default
 * locale of node-forge may use a comma).
 *
 * @param {number} num - The number to format.
 * @param {number} decimals - Number of decimal places.
 * @returns {string} The formatted number with a dot decimal separator.
 */
function formatNumberDot(num, decimals) {
  return node_forge.util.formatNumber(num, decimals).replace(/,/g, '.');
}

describe('util.formatSize', function () {
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should format bytes correctly (size < 1 KiB)', function () {
    // 0 bytes
    assert.strictEqual(node_forge.util.formatSize(0), '0 bytes');
    // 1 byte
    assert.strictEqual(node_forge.util.formatSize(1), '1 bytes');
    // 999 bytes
    assert.strictEqual(node_forge.util.formatSize(999), '999 bytes');
  });

  it('should format KiB correctly (1 KiB ≤ size < 1 MiB)', function () {
    // Exactly 1 KiB
    assert.strictEqual(node_forge.util.formatSize(1024), '1 KiB');
    // Slightly more than 1 KiB – rounding to 0 decimals should still be 1 KiB
    assert.strictEqual(node_forge.util.formatSize(1025), '1 KiB');
    // 1.5 KiB → 1.5 rounds to 2 when 0 decimals are used
    assert.strictEqual(node_forge.util.formatSize(1536), '2 KiB');
    // Upper bound before MiB (just under 1 MiB)
    const justUnderMiB = 1048575; // 1024*1024 - 1
    const expectedKiB = node_forge.util.formatNumber(justUnderMiB / 1024, 0) + ' KiB';
    assert.strictEqual(node_forge.util.formatSize(justUnderMiB), expectedKiB);
  });

  it('should format MiB correctly (1 MiB ≤ size < 1 GiB)', function () {
    // Exactly 1 MiB
    assert.strictEqual(node_forge.util.formatSize(1048576), '1.00 MiB');
    // 1.5 MiB → 1.50 MiB (2 decimal places)
    const oneHalfMiB = 1048576 * 1.5;
    const expected = formatNumberDot(oneHalfMiB / 1048576, 2) + ' MiB';
    assert.strictEqual(node_forge.util.formatSize(oneHalfMiB), expected);
    // Upper bound before GiB (just under 1 GiB)
    const justUnderGiB = 1073741823; // 1024*1024*1024 - 1
    const expectedMiB = formatNumberDot(justUnderGiB / 1048576, 2) + ' MiB';
    assert.strictEqual(node_forge.util.formatSize(justUnderGiB), expectedMiB);
  });

  it('should format GiB correctly (size ≥ 1 GiB)', function () {
    // Exactly 1 GiB
    assert.strictEqual(node_forge.util.formatSize(1073741824), '1.00 GiB');
    // 2.75 GiB → 2.75 GiB (2 decimal places)
    const twoPoint75GiB = 1073741824 * 2.75;
    const expected = formatNumberDot(twoPoint75GiB / 1073741824, 2) + ' GiB';
    assert.strictEqual(node_forge.util.formatSize(twoPoint75GiB), expected);
  });

  it('should handle non‑integer and very large numbers', function () {
    // Non‑integer bytes (should be treated as a number)
    const size = 12345.67;
    const expectedKiB = node_forge.util.formatNumber(size / 1024, 0) + ' KiB';
    assert.strictEqual(node_forge.util.formatSize(size), expectedKiB);

    // Very large number (multiple GiB)
    const huge = 5 * 1073741824 + 123456789; // >5 GiB
    const expectedGiB = formatNumberDot(huge / 1073741824, 2) + ' GiB';
    assert.strictEqual(node_forge.util.formatSize(huge), expectedGiB);
  });
});
