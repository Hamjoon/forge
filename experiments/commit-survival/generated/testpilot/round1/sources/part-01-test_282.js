let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.sha384.create', function(done) {
        // Create a SHA-384 message digest instance
        const md = node_forge.md.sha384.create();

        // Verify that the instance has the expected methods
        assert.strictEqual(typeof md.update, 'function', 'md.update should be a function');
        assert.strictEqual(typeof md.digest, 'function', 'md.digest should be a function');

        // Update the digest with some data
        const testString = 'The quick brown fox jumps over the lazy dog';
        md.update(testString);

        // Compute the digest
        const digest = md.digest();

        // The digest should be a forge.util.ByteStringBuffer
        assert.strictEqual(typeof digest.getBytes, 'function', 'digest should be a ByteStringBuffer');

        // SHA‑384 produces a 48‑byte (384‑bit) output
        assert.strictEqual(digest.length(), 48, 'SHA‑384 digest length should be 48 bytes');

        // The hex representation should be 96 characters long
        const hex = digest.toHex();
        assert.strictEqual(hex.length, 96, 'Hex string length should be 96 characters');

        // Verify that creating a second instance yields an independent object
        const md2 = node_forge.md.sha384.create();
        md2.update('different data');
        const digest2 = md2.digest();
        assert.notStrictEqual(digest.toHex(), digest2.toHex(), 'Two independent digests should differ');

        done();
    });
});