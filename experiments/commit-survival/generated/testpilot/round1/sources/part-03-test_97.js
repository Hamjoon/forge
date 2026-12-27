let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.formatNumber', function(done) {
    // basic example from the source comment
    assert.strictEqual(
      node_forge.util.formatNumber(1234.5678, 2, '.', ''),
      '1234.57'
    );

    // thousands separator
    assert.strictEqual(
      node_forge.util.formatNumber(1234.5678, 2, '.', ','),
      '1,234.57'
    );

    // no decimal part
    assert.strictEqual(
      node_forge.util.formatNumber(1234, 0, '.', ','),
      '1,234'
    );

    // negative numbers
    assert.strictEqual(
      node_forge.util.formatNumber(-1234.5, 2, '.', ','),
      '-1,234.50'
    );

    // custom decimal point and thousands separator
    assert.strictEqual(
      node_forge.util.formatNumber(1234.5, 2, ',', '.'),
      '1.234,50'
    );

    // large number with default separators (',' as thousands, '.' as decimal)
    assert.strictEqual(
      node_forge.util.formatNumber(123456789.123, 3, '.', ','),
      '123,456,789.123'
    );

    // calling with only the number – should use defaults (2 decimals, ',' decimal point, '.' thousands)
    assert.strictEqual(
      node_forge.util.formatNumber(1234.5),
      '1.234,50'
    );

    done();
  });
});