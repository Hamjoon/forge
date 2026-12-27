let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[0].digest', function(done) {
        // Ensure the first entropy pool exists
        const pool = node_forge.random.pools[0];
        assert(pool, 'random pool should exist');

        // Get a digest object from the pool
        const md = pool.digest();
        assert(md, 'digest() should return an object');

        // The digest object should expose a toHex() method
        assert.strictEqual(typeof md.toHex, 'function', 'digest object must have toHex()');

        // Convert the digest to a hex string
        const hex = md.toHex();
        assert.strictEqual(typeof hex, 'string', 'toHex() should return a string');

        // The default digest algorithm for the pool is SHA‑256,
        // which yields a 256‑bit (64‑hex‑character) string.
        assert.ok(/^[0-9a-f]{64}$/i.test(hex), 'hex string should be 64 hex characters');

        done();
    });
});