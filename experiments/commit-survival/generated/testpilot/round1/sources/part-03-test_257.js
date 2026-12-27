let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.md.algorithms.sha512.sha224.create', function(done) {
        // Create a SHA‑224 hash instance
        let md = node_forge.md.algorithms.sha512.sha224.create();

        // Update the hash with a known test vector ("abc")
        md.update('abc', 'utf8');

        // Compute the digest and convert it to a hex string
        let digest = md.digest().toHex();

        // Expected SHA‑224 digest for "abc"
        let expected = '23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7';

        // Verify that the computed digest matches the expected value
        assert.strictEqual(digest, expected);
        done();
    });
});