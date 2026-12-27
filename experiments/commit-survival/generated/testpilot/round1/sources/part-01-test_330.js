let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[5].digest', function(done) {
        // Ensure the pool at index 5 exists
        const pool = node_forge.random.pools[5];
        assert(pool, 'Expected random pool at index 5 to exist');

        // Call the digest method
        const digest = pool.digest();

        // The digest method returns a Uint8Array (or Buffer). Verify its type.
        const isUint8Array = typeof Uint8Array !== 'undefined' && digest instanceof Uint8Array;
        const isBuffer = typeof Buffer !== 'undefined' && Buffer.isBuffer(digest);
        assert(isUint8Array || isBuffer, 'Digest should be a Uint8Array or Buffer');

        // Convert the binary data to a hex string for easier assertions
        const digestHex = Buffer.from(digest).toString('hex');

        // Verify the result is a non‑empty string
        assert.strictEqual(typeof digestHex, 'string', 'Digest should be a string after conversion');
        assert(digestHex.length > 0, 'Digest string should not be empty');

        // Optionally, call it again to ensure it still works and returns a Uint8Array/Buffer
        const secondDigest = pool.digest();
        const isUint8Array2 = typeof Uint8Array !== 'undefined' && secondDigest instanceof Uint8Array;
        const isBuffer2 = typeof Buffer !== 'undefined' && Buffer.isBuffer(secondDigest);
        assert(isUint8Array2 || isBuffer2, 'Second digest should be a Uint8Array or Buffer');

        const secondDigestHex = Buffer.from(secondDigest).toString('hex');
        assert.strictEqual(typeof secondDigestHex, 'string', 'Second digest should also be a string after conversion');
        assert(secondDigestHex.length > 0, 'Second digest string should not be empty');

        done();
    });
});