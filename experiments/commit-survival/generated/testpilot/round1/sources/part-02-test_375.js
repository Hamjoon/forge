let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[12].digest', function(done) {
        // Verify that the pool at index 12 exists
        const pool = node_forge.random.pools[12];
        assert(pool, 'Expected random pool at index 12 to exist');

        // Call the digest method – it returns a ByteBuffer object
        const digestBuffer = pool.digest();
        assert(digestBuffer, 'Digest buffer should be returned');

        // The ByteBuffer should expose a method to get the raw binary string
        // (Forge's ByteBuffer uses .bytes() to retrieve the underlying string)
        assert.strictEqual(
            typeof digestBuffer.bytes,
            'function',
            'Digest buffer should have a .bytes() method'
        );

        // Convert the buffer to a binary string
        const digest = digestBuffer.bytes();

        // Now we can assert on the string representation
        assert.strictEqual(
            typeof digest,
            'string',
            'Digest should be a string after calling .bytes()'
        );

        // The digest produced by Forge's pool is a SHA‑1 hash (20 bytes)
        assert.strictEqual(
            digest.length,
            20,
            'Digest length should be 20 bytes'
        );

        done();
    });
});