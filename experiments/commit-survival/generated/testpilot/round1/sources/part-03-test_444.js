let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[31].digest', function(done) {
        // Invoke the digest method on the 32nd entropy pool
        const digest1 = node_forge.random.pools[31].digest();

        // In recent versions `digest()` returns a Buffer, not a plain string
        // Verify that we got a Buffer instance
        assert(Buffer.isBuffer(digest1), 'digest should be a Buffer');

        // SHA‑1 (the algorithm used internally) produces a 20‑byte hash
        // Buffer length is measured in bytes, so it should be 20
        assert.strictEqual(digest1.length, 20);

        // Calling digest again without modifying the pool should yield the same result
        const digest2 = node_forge.random.pools[31].digest();
        // Buffers are compared with `equals`
        assert(digest1.equals(digest2), 'digests should be identical');

        done();
    });
});