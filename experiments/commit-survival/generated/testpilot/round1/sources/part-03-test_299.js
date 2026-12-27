let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[3].digest', function(done) {
        // Obtain the fourth entropy pool (index 3)
        const pool = node_forge.random.pools[3];
        assert(pool, 'The entropy pool should exist');

        // Compute the digest once
        const digest1 = pool.digest();
        // The digest should be a forge ByteStringBuffer
        assert(typeof digest1.getBytes === 'function', 'Digest should be a ByteStringBuffer');

        const bytes1 = digest1.getBytes();
        // SHA‑256 produces a 32‑byte (256‑bit) output
        assert.strictEqual(bytes1.length, 32, 'Digest length should be 32 bytes');

        // Compute the digest a second time – it must be identical
        const digest2 = pool.digest();
        const bytes2 = digest2.getBytes();
        assert.strictEqual(bytes1, bytes2, 'Digest should be deterministic across calls');

        done();
    });
});