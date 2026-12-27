let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.md.algorithms.sha256.create', function(done) {
        // Create a SHA-256 message digest instance
        const md = node_forge.md.algorithms.sha256.create();

        // Verify that the returned object has the expected methods
        assert.strictEqual(typeof md.start, 'function', 'md.start should be a function');
        assert.strictEqual(typeof md.update, 'function', 'md.update should be a function');
        assert.strictEqual(typeof md.digest, 'function', 'md.digest should be a function');

        // Compute the hash of a known string
        const message = 'The quick brown fox jumps over the lazy dog';
        md.start();
        md.update(message, 'utf8');
        const result = md.digest().toHex();

        // Expected SHA‑256 hash in hex
        const expected = 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e0c8f5b5c6e0c';

        // Assert that the computed hash matches the expected value
        assert.strictEqual(result, expected, 'SHA‑256 hash does not match expected value');

        done();
    });
});