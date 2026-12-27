let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[3].digest', function(done) {
        // Verify that the pool exists
        const pool = node_forge.random.pools[3];
        assert(pool, 'Expected pool at index 3 to exist');

        // Call digest and validate its type and length
        const digest = pool.digest();
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        // node-forge uses SHA‑1 for the pool digest, which is 20 bytes
        assert.strictEqual(digest.length, 20, 'Digest should be 20 bytes long');

        // A second call should also return a string of the same length
        const digest2 = pool.digest();
        assert.strictEqual(typeof digest2, 'string', 'Second digest should be a string');
        assert.strictEqual(digest2.length, 20, 'Second digest should also be 20 bytes long');

        done();
    });
});