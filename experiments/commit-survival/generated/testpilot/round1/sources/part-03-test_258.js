let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.md.algorithms.sha512.sha224.create', function(done) {
        // Create the SHA‑512/224 message‑digest object
        const md = node_forge.md.algorithms.sha512.sha224.create();
        // Basic sanity checks
        assert.ok(md, 'The create() function should return an object');
        assert.strictEqual(typeof md.start, 'function', 'Object should have a start() method');
        assert.strictEqual(typeof md.update, 'function', 'Object should have an update() method');
        assert.strictEqual(typeof md.digest, 'function', 'Object should have a digest() method');

        // Run a simple hash operation
        md.start();
        md.update('test', 'utf8');
        const digest = md.digest();

        // SHA‑512/224 produces a 224‑bit (28‑byte) digest
        assert.strictEqual(digest.length(), 28, 'Digest length should be 28 bytes for SHA‑512/224');
        // The hex representation should therefore be 56 characters long
        const hex = digest.toHex();
        assert.strictEqual(hex.length, 56, 'Hex string length should be 56 characters for SHA‑512/224');

        done();
    });
});