let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[23].digest', function(done) {
        // Ensure the pool exists and has a digest method
        const pool = node_forge.random.pools[23];
        assert(pool, 'Pool 23 should exist');
        assert.strictEqual(typeof pool.digest, 'function', 'Pool should have a digest method');

        // First digest
        const digest1 = pool.digest();
        assert(digest1 && typeof digest1.toHex === 'function', 'Digest should expose toHex()');
        const hex1 = digest1.toHex();
        assert(typeof hex1 === 'string' && hex1.length > 0, 'First hex string should be non‑empty');

        // Change the internal state of the pool before taking the second digest.
        // Consuming a few random bytes forces the pool to reseed / update its state.
        node_forge.random.getBytes(1);

        // Second digest – should now be different because the pool state changed
        const digest2 = pool.digest();
        const hex2 = digest2.toHex();
        assert(typeof hex2 === 'string' && hex2.length > 0, 'Second hex string should be non‑empty');
        assert.notStrictEqual(hex1, hex2, 'Two successive digests should differ');

        done();
    });
});