let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha512.sha384.create', function(done) {
        try {
            // Create a SHA‑384 hash instance via the wrapper function
            const sha384 = node_forge.md.algorithms.sha512.sha384.create();

            // Verify that the returned object has the expected API
            assert.strictEqual(typeof sha384.update, 'function');
            assert.strictEqual(typeof sha384.digest, 'function');

            // Compute the hash of a known string
            sha384.update('abc', 'utf8');
            const resultHex = sha384.digest().toHex();

            // Expected SHA‑384 digest for "abc" (hex string)
            const expectedHex = 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7';

            // Compare the computed digest with the expected value
            assert.strictEqual(resultHex, expectedHex);
            done();
        } catch (err) {
            done(err);
        }
    });
});