let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha512.sha384.create', function(done) {
        // Use Node's built‑in crypto module to generate the expected SHA‑384 hash.
        const crypto = require('crypto');
        const message = 'The quick brown fox jumps over the lazy dog';

        // Create a SHA‑384 digest using the forge implementation.
        const md = node_forge.md.algorithms.sha512.sha384.create();
        md.update(message);
        const forgeDigest = md.digest().toHex();

        // Compute the same digest with Node's crypto for verification.
        const expected = crypto.createHash('sha384').update(message).digest('hex');

        // Verify that both digests match.
        assert.strictEqual(forgeDigest, expected);
        done();
    });
});