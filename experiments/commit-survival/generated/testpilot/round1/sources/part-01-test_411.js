let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[21].digest', function(done) {
        // Verify that the pool at index 21 exists
        const pool = node_forge.random.pools[21];
        assert(pool, 'Expected pool at index 21 to exist');

        // Call digest and verify the result is a non‑empty string (or Buffer)
        const digest = pool.digest();

        // node‑forge may return a Buffer (object) instead of a raw string.
        const isStringOrBuffer = typeof digest === 'string' || Buffer.isBuffer(digest);
        assert(isStringOrBuffer, 'Digest should be a string or Buffer');

        // Ensure we have some data – both strings and Buffers have a length property.
        assert(digest.length > 0, 'Digest should not be empty');

        // Call digest a second time to ensure consistent return type/size
        const digest2 = pool.digest();
        const isStringOrBuffer2 = typeof digest2 === 'string' || Buffer.isBuffer(digest2);
        assert(isStringOrBuffer2, 'Second digest should be a string or Buffer');
        assert(digest2.length > 0, 'Second digest should not be empty');

        done();
    });
});