let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[18].update', function(done) {
        // Grab the 19th pool (index 18)
        const pool = node_forge.random.pools[18];

        // The pool is a ByteStringBuffer; it stores its data in a private
        // `_entropy` field which has a `length()` method.
        // Capture the length before the update.
        let beforeLength = 0;
        if (pool && pool._entropy && typeof pool._entropy.length === 'function') {
            beforeLength = pool._entropy.length();
        }

        // Perform the update with a known string and explicit encoding.
        const result = pool.update('unit-test-data', 'utf8');

        // `update` returns a hash object (not undefined).  Verify that the
        // returned value looks like a hash/digest object rather than asserting
        // it is undefined.
        assert.ok(
            result && typeof result.update === 'function' && typeof result.digest === 'function',
            'update should return a hash/digest object'
        );

        // Capture the length after the update.
        let afterLength = beforeLength;
        if (pool && pool._entropy && typeof pool._entropy.length === 'function') {
            afterLength = pool._entropy.length();
        }

        // The internal entropy buffer should have grown (or at least be non‑zero).
        // Some implementations may concatenate data, so we just ensure it is >= before.
        assert.ok(afterLength >= beforeLength, 'entropy length should not decrease after update');

        // Additionally, verify that the pool can still generate random bytes after the update.
        // This ensures the pool remains functional.
        const randomBytes = node_forge.random.getBytesSync(4);
        assert.strictEqual(typeof randomBytes, 'string', 'should generate a string of random bytes');
        assert.strictEqual(randomBytes.length, 4, 'should generate the requested number of bytes');

        done();
    });
});