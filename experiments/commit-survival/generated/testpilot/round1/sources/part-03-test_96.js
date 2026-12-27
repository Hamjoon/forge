let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.formatNumber', function(done) {
        const fmt = node_forge.util.formatNumber;

        // Basic formatting with default separators
        assert.strictEqual(fmt(12345.6789, 2), '12,345.68');

        // Custom decimal point and thousands separator
        assert.strictEqual(fmt(12345.6789, 2, ',', '.'), '12.345,68');

        // Zero decimals (should round to nearest integer)
        assert.strictEqual(fmt(12345.6, 0), '12,346');

        // Negative numbers retain sign
        assert.strictEqual(fmt(-9876.543, 2), '-9,876.54');

        // Large number with custom thousands separator and no decimal part
        assert.strictEqual(fmt(1000000, 0, ',', ' '), '1 000 000');

        // Rounding edge case (1.005 should round to 1.01)
        assert.strictEqual(fmt(1.005, 2), '1.01');

        // No thousands separator (empty string)
        assert.strictEqual(fmt(1234.5, 1, '.', ''), '1234.5');

        done();
    });
});