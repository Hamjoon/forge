let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // use the proper namespace

describe('test node_forge', function() {
    it('test node_forge.util.deflate', function(done) {
        const original = 'The quick brown fox jumps over the lazy dog';

        // Deflate/inflate with default (raw = false)
        const compressed = forge.util.deflate(original);               // default options
        const inflated = forge.util.inflate(compressed);
        assert.strictEqual(inflated, original, 'Inflated data should match original (default mode)');

        // Deflate/inflate with raw = true (must pass an options object)
        const compressedRaw = forge.util.deflate(original, { raw: true });
        const inflatedRaw = forge.util.inflate(compressedRaw, { raw: true });
        assert.strictEqual(inflatedRaw, original, 'Inflated data should match original (raw mode)');

        done();
    });
});