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

        // The digest should be a non‑empty value (string or Buffer)
        assert.ok(digest1, 'Digest should be truthy');
        const isString = typeof digest1 === 'string';
        const isBuffer = Buffer.isBuffer(digest1);
        assert.ok(isString || isBuffer, 'Digest should be a string or Buffer');
        // If it's a string or Buffer, it should have a length > 0
        assert.ok(digest1.length > 0, 'Digest should not be empty');

        // A second call should produce a different value (entropy changes)
        const digest2 = pool.digest();
        assert.ok(digest2, 'Second digest should be truthy');

        // Compare the raw bytes – convert both to Buffer for a reliable comparison
        const buf1 = isString ? Buffer.from(digest1, 'binary') : digest1;
        const buf2 = typeof digest2 === 'string' ? Buffer.from(digest2, 'binary') : digest2;

        assert.notDeepStrictEqual(buf1, buf2, 'Two digests should differ');

        done();
    });
});