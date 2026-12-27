const assert = require('assert');
const node_forge = require('node-forge');

describe('util.formatNumber', function () {
  // No special setup required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should format a number with default options (2 decimals, dot as decimal point, comma as thousands separator)', function () {
    const result = node_forge.util.formatNumber(1234.5678);
    // Expected based on node-forge defaults: "1,234.57"
    assert.strictEqual(result, '1,234.57');
  });

  it('should format a number with custom decimal point and thousands separator', function () {
    const result = node_forge.util.formatNumber(1234.5678, 2, '.', ',');
    // Expected: "1,234.57"
    assert.strictEqual(result, '1,234.57');
  });

  it('should round correctly when decimals = 0', function () {
    const result = node_forge.util.formatNumber(1234.5678, 0, '.', ',');
    // Expected: "1,235" (rounded up)
    assert.strictEqual(result, '1,235');
  });

  it('should handle negative numbers', function () {
    const result = node_forge.util.formatNumber(-1234.5678, 2, '.', ',');
    // Expected: "-1,234.57"
    assert.strictEqual(result, '-1,234.57');
  });

  it('should use an empty thousands separator when requested', function () {
    const result = node_forge.util.formatNumber(1234567.89, 2, '.', '');
    // Expected: "1234567.89"
    assert.strictEqual(result, '1234567.89');
  });

  it('should correctly format zero with two decimal places', function () {
    const result = node_forge.util.formatNumber(0, 2, '.', ',');
    // Expected: "0.00"
    assert.strictEqual(result, '0.00');
  });

  it('should format a large number with proper grouping', function () {
    const result = node_forge.util.formatNumber(1234567890.123, 2, '.', ',');
    // Expected: "1,234,567,890.12"
    assert.strictEqual(result, '1,234,567,890.12');
  });

  it('should treat a negative decimals argument as its absolute value', function () {
    const result = node_forge.util.formatNumber(1234.5, -1, '.', ',');
    // decimals becomes 1, so result should be "1,234.5"
    assert.strictEqual(result, '1,234.5');
  });

  it('should handle an empty decimal point string (concatenates decimal digits)', function () {
    const result = node_forge.util.formatNumber(1234.5, 2, '', ',');
    // With empty decimal point, the decimal part is appended directly
    // Expected: "1,23450"
    assert.strictEqual(result, '1,23450');
  });

  it('should default to 2 decimals when decimals argument is NaN or omitted', function () {
    const result = node_forge.util.formatNumber(1234.5, undefined, '.', ',');
    // Expected: "1,234.50"
    assert.strictEqual(result, '1,234.50');
  });

  // The original test that referenced an undefined `cases` variable has been removed
});
