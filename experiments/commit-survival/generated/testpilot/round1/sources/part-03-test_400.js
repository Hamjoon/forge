let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[23].digest', function(done) {
        // Verify that the pool exists
        const pool = node_forge.random.pools[23];
        assert(pool, 'Pool 23 should exist');

        // Call digest and validate its type and content
        const digest1 = pool.digest();
        assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
        assert(digest1.length > 0, 'Digest should not be empty');

        // Call digest again to ensure it produces a different value (non‑deterministic)
        const digest2 = pool.digest();
        assert.notStrictEqual(digest1, digest2, 'Subsequent digests should differ');

        done();
    });
});