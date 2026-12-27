let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[24].digest', function(done) {
        // Verify that the pool at index 24 exists
        const pool = node_forge.random.pools[24];
        assert.ok(pool, 'Expected pool at index 24 to exist');

        // Call the digest method – it returns a ByteBuffer, so convert it to a hex string
        const digestBuffer = pool.digest();
        // `toHex()` is provided by forge's ByteBuffer implementation
        const digest = typeof digestBuffer.toHex === 'function'
            ? digestBuffer.toHex()
            : Buffer.from(digestBuffer).toString('hex'); // fallback for unexpected types

        // The digest should now be a non‑empty string (hex representation)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert.ok(digest.length > 0, 'Digest should not be empty');
        // Ensure it looks like a hex string
        assert.match(digest, /^[0-9a-f]+$/i, 'Digest should be hex characters');

        done();
    });
});