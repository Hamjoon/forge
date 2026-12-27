let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[16].update', function(done) {
        // The random pools array is defined with 16 entries (indices 0‑15).
        // Therefore pools[16] is undefined and attempting to call update on it
        // should throw a TypeError. This verifies that the code behaves as
        // expected when an out‑of‑range pool is accessed.
        const pool = node_forge.random.pools[16];
        assert.strictEqual(pool, undefined, 'Expected pools[16] to be undefined');

        assert.throws(() => {
            // This line should throw because pool is undefined.
            node_forge.random.pools[16].update('test message', 'utf8');
        }, TypeError, 'Calling update on undefined should throw TypeError');

        done();
    });
});