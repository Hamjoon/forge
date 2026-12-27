let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[31].digest', function(done) {
        // Invoke the digest method on the 32nd entropy pool
        const digest1 = node_forge.random.pools[31].digest();

        // The digest should be a binary string
        assert.strictEqual(typeof digest1, 'string');

        // SHA‑1 (the algorithm used internally) produces a 20‑byte hash
        // In node‑forge binary strings each byte is a character, so length should be 20
        assert.strictEqual(digest1.length, 20);

        // Calling digest again without modifying the pool should yield the same result
        const digest2 = node_forge.random.pools[31].digest();
        assert.strictEqual(digest1, digest2);

        done();
    });
});