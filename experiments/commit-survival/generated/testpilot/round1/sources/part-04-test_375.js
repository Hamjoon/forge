let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[14].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[14];
        assert.ok(pool, 'Pool 14 should exist');

        // Call the digest method
        const digest1 = pool.digest();
        // The digest should be a non‑empty string (binary data)
        assert.ok(digest1, 'Digest should be truthy');
        assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
        assert.ok(digest1.length > 0, 'Digest should not be empty');

        // A second call should produce a different value (entropy changes)
        const digest2 = pool.digest();
        assert.ok(digest2, 'Second digest should be truthy');
        assert.notStrictEqual(digest1, digest2, 'Two digests should differ');

        done();
    });
});