let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.seedFileSync', function(done) {
        // Request a specific number of random bytes
        const needed = 16;
        const result = node_forge.random.seedFileSync(needed);

        // The function should return a string
        assert.strictEqual(typeof result, 'string');

        // The string should not be empty for a non‑zero request
        assert.ok(result.length > 0, 'Resulting string should have length > 0');

        // Request zero bytes – should return an empty string
        const emptyResult = node_forge.random.seedFileSync(0);
        assert.strictEqual(emptyResult, '', 'Zero‑byte request should return empty string');

        done();
    });
});