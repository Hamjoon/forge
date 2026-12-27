let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.deflate', function(done) {
        const original = 'The quick brown fox jumps over the lazy dog';

        // Deflate/inflate with default (raw = false)
        const compressed = node_forge.util.deflate(original);
        const inflated = node_forge.util.inflate(compressed);
        assert.strictEqual(inflated, original, 'Inflated data should match original (default mode)');

        // Deflate/inflate with raw = true
        const compressedRaw = node_forge.util.deflate(original, true);
        const inflatedRaw = node_forge.util.inflate(compressedRaw, true);
        assert.strictEqual(inflatedRaw, original, 'Inflated data should match original (raw mode)');

        done();
    });
});