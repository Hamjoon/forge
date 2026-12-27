let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha512.sha224.create', function(done) {
        // Message to hash
        const message = 'The quick brown fox jumps over the lazy dog';

        // Expected SHA-224 using Node's built‑in crypto module
        const crypto = require('crypto');
        const expectedHex = crypto.createHash('sha224').update(message).digest('hex');

        // Compute SHA-224 using node‑forge
        const md = node_forge.md.sha224.create();
        md.update(message);
        const actualHex = md.digest().toHex();

        // Verify that both digests match
        assert.strictEqual(actualHex, expectedHex, 'node-forge SHA‑224 digest does not match expected value');

        done();
    });
});