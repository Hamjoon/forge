let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha1.create', function(done) {
        // Create a SHA-1 message digest instance
        const sha1 = node_forge.md.algorithms.sha1.create();

        // Verify that the instance has the expected API
        assert.ok(typeof sha1.update === 'function', 'update should be a function');
        assert.ok(typeof sha1.digest === 'function', 'digest should be a function');

        // Compute the SHA-1 hash of the string "abc"
        sha1.update('abc');
        const resultHex = sha1.digest().toHex();

        // Known SHA-1 hash for "abc"
        const expectedHex = 'a9993e364706816aba3e25717850c26c9cd0d89d';
        assert.strictEqual(resultHex, expectedHex, 'SHA-1 hash does not match expected value');

        done();
    });
});