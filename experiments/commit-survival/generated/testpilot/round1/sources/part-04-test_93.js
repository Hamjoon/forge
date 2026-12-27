let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.inflate', function(done) {
        const original = 'The quick brown fox jumps over the lazy dog';
        // Compress the original string using Forge's deflate.
        const compressed = node_forge.util.deflate(original);
        // Decompress using the three‑argument form of inflate (api = null).
        const inflated = node_forge.util.inflate(null, compressed, false);
        // Verify that the decompressed output matches the original input.
        assert.strictEqual(inflated, original);
        done();
    });
});