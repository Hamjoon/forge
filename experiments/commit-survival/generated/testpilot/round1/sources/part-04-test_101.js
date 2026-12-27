let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.formatSize', function(done) {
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