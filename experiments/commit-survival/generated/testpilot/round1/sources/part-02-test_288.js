let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.md5.create', function(done) {
        // Create an MD5 message digest instance
        const md = node_forge.md.algorithms.md5.create();

        // Verify that the instance has the expected methods
        assert.strictEqual(typeof md.update, 'function', 'md.update should be a function');
        assert.strictEqual(typeof md.digest, 'function', 'md.digest should be a function');

        // Compute MD5 of a known string
        const input = 'The quick brown fox jumps over the lazy dog';
        const expectedHex = '9e107d9d372bb6826bd81d3542a419d6'; // MD5 of the input string

        md.update(input, 'utf8');
        const resultHex = md.digest().toHex();

        // Verify the computed hash matches the expected value
        assert.strictEqual(resultHex, expectedHex, 'MD5 hash should match the known value');

        done();
    });
});