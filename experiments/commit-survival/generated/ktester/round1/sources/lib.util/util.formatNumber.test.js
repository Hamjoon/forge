const assert = require('assert');
const node_forge = require('node-forge');

describe('util.formatNumber', function () {
  // No special global setup is required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should format a number with default options (2 decimals, "," as decimal point, "." as thousands separator)', function () {
    const result = node_forge.util.formatNumber(1234);
    // 1234 → "1.234,00"
    assert.strictEqual(result, '1.234,00');
  });

  it('should format with custom decimal point and thousands separator', function () {
    const result = node_forge.util.formatNumber(1234.5678, 2, ',', '.');
    // 1234.5678 → "1.234,57"
    assert.strictEqual(result, '1.234,57');
  });

  it('should format with a comma as thousands separator and a dot as decimal point', function () {
    const result = node_forge.util.formatNumber(1234.5678, 2, '.', ',');
    // 1234.5678 → "1,234.57"
    assert.strictEqual(result, '1,234.57');
  });

  it('should omit thousands separator when an empty string is supplied', function () {
    const result = node_forge.util.formatNumber(1234567.89, 2, '.', '');
    // 1234567.89 → "1234567.89"
    assert.strictEqual(result, '1234567.89');
  });

  it('should correctly round numbers when decimals = 0', function () {
    const result = node_forge.util.formatNumber(1234.5, 0, '.', ',');
    // 1234.5 → "1,235"
    assert.strictEqual(result, '1,235');
  });

  it('should handle negative numbers with custom separators', function () {
    const result = node_forge.util.formatNumber(-1234.5, 2, '.', ',');
    // -1234.5 → "-1,234.50"
    assert.strictEqual(result, '-1,234.50');
  });

  it('should round up correctly when the fraction is close to the next integer', function () {
    const result = node_forge.util.formatNumber(0.9999, 2);
    // default separators → "1,00"
    assert.strictEqual(result, '1,00');
  });

  it('should default to 2 decimal places when decimals argument is omitted', function () {
    const result = node_forge.util.formatNumber(9876.5);
    // default separators → "9.876,50"
    assert.strictEqual(result, '9.876,50');
  });
});
