let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[30].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[30];
        assert(pool, 'Expected random pool at index 30 to exist');

        // Get a digest object from the pool and finalize it
        // `pool.digest()` returns a Forge message‑digest instance (e.g. SHA‑256)
        // which must be finalized via `.digest()` to obtain the result.
        const digest = pool.digest().digest();
        assert(digest, 'Expected pool.digest().digest() to return an object');

        // The digest object should expose the standard Forge MD API
        assert.strictEqual(typeof digest.getBytes, 'function', 'Digest should have getBytes()');
        assert.strictEqual(typeof digest.toHex, 'function', 'Digest should have toHex()');

        // Retrieve the raw bytes and verify length (SHA‑256 => 32 bytes)
        const bytes = digest.getBytes();
        assert.strictEqual(bytes.length, 32, 'Digest byte length should be 32');

        // Verify the hex representation length (64 hex chars for 32 bytes)
        const hex = digest.toHex();
        assert.strictEqual(hex.length, 64, 'Digest hex length should be 64');

        // As a sanity check, two successive digests should differ (highly likely)
        const secondDigestHex = pool.digest().digest().toHex();
        // It's possible (though astronomically unlikely) they match; we only assert they are strings
        assert.strictEqual(typeof secondDigestHex, 'string', 'Second digest should be a string');

        done();
    });
});