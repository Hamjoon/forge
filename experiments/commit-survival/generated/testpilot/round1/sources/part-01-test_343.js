let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[8].update', function(done) {
        // Grab the pool at index 8
        const pool = node_forge.random.pools[8];

        // Verify that the pool has an update method
        assert.strictEqual(typeof pool.update, 'function');

        // Call update with a known string and encoding
        const ret = pool.update('test message', 'utf8');

        // The update method should return the pool itself (for chaining)
        assert.strictEqual(ret, pool);

        // After updating, digest should produce a ByteStringBuffer object.
        const digestObj = pool.digest();
        assert.strictEqual(typeof digestObj, 'object');

        // Convert the ByteStringBuffer to a binary string.
        const digest = digestObj.getBytes();
        assert.strictEqual(typeof digest, 'string');
        // For the default SHA‑256 pool the digest length is 32 bytes.
        assert.strictEqual(digest.length, 32);

        // Convert the binary digest to hex and verify its length (64 hex chars)
        const hex = node_forge.util.bytesToHex(digest);
        assert.strictEqual(hex.length, 64);

        done();
    });
});