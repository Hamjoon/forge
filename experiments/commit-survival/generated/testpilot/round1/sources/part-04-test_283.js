let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha1.create', function(done) {
        // Test vector 1: empty string
        const mdEmpty = node_forge.md.sha1.create();
        mdEmpty.update('');
        const digestEmpty = mdEmpty.digest().toHex();
        const expectedEmpty = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
        assert.strictEqual(digestEmpty, expectedEmpty, 'SHA-1 of empty string should match known vector');

        // Test vector 2: "The quick brown fox jumps over the lazy dog"
        const testString = 'The quick brown fox jumps over the lazy dog';
        const mdKnown = node_forge.md.sha1.create();
        mdKnown.update(testString);
        const digestKnown = mdKnown.digest().toHex();
        const expectedKnown = '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12';
        assert.strictEqual(digestKnown, expectedKnown, 'SHA-1 of known string should match known vector');

        done();
    });
});