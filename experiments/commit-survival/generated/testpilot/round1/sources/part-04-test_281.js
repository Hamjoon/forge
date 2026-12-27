let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha1.create', function(done) {
        // Helper to compute SHA-1 hex digest using the low‑level API
        function sha1Hex(message, encoding) {
            // create the SHA-1 message‑digest object
            const md = node_forge.md.algorithms.sha1.create();
            // update with the message (use utf8 encoding for strings)
            md.update(message, encoding);
            // get the raw bytes of the digest
            const digestBytes = md.digest().getBytes();
            // convert to hex string
            return node_forge.util.bytesToHex(digestBytes);
        }

        // Test vector 1: empty string
        const emptyHash = sha1Hex('', 'utf8');
        assert.strictEqual(
            emptyHash,
            'da39a3ee5e6b4b0d3255bfef95601890afd80709',
            'SHA-1 of empty string should match known vector'
        );

        // Test vector 2: "abc"
        const abcHash = sha1Hex('abc', 'utf8');
        assert.strictEqual(
            abcHash,
            'a9993e364706816aba3e25717850c26c9cd0d89d',
            'SHA-1 of "abc" should match known vector'
        );

        // Test vector 3: longer message
        const longMsg = 'The quick brown fox jumps over the lazy dog';
        const longHash = sha1Hex(longMsg, 'utf8');
        assert.strictEqual(
            longHash,
            '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
            'SHA-1 of known pangram should match known vector'
        );

        done();
    });
});