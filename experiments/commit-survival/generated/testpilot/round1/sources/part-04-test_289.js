let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha512.create', function(done) {
        // Create a SHA-512 message digest using the algorithm factory
        const md = node_forge.md.algorithms.sha512.create();

        // Initialise the digest (required for the algorithm objects)
        md.start();

        // Update the digest with a known input string
        md.update('The quick brown fox jumps over the lazy dog', 'utf8');

        // Compute the hash and convert it to a hex string
        const result = md.digest().toHex();

        // Expected SHA‑512 hash for the input string
        const expected = '07e547d9586f6a73f73fbac0435ed76951218fb7d0c8d788a309d785436bbb642e93a252a954f23912547d1e8a3b5ed6e1bfd7097821233fa0538f3db854fee6';

        // Verify that the computed hash matches the expected value
        assert.strictEqual(result, expected);
        done();
    });
});