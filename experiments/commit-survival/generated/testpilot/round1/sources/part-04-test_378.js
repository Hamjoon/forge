let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[14].digest', function(done) {
        // Grab the specific random pool
        const pool = node_forge.random.pools[14];

        // First digest – should be a forge buffer with a 32‑byte SHA‑256 output
        const digest1 = pool.digest();
        assert(digest1 && typeof digest1.getBytes === 'function',
            'digest should return a forge buffer');
        const bytes1 = digest1.getBytes();
        assert.strictEqual(bytes1.length, 32,
            'SHA‑256 digest length should be 32 bytes');

        // A second digest without any state change should be identical
        const digest2 = pool.digest();
        const bytes2 = digest2.getBytes();
        assert.strictEqual(bytes1, bytes2,
            'Digest should be deterministic when the pool state does not change');

        // Add some entropy to the pool – this should alter the internal state
        const entropy = node_forge.util.createBuffer('test entropy');
        // Use the public API to add entropy to the default random instance
        // (the internal pool objects don’t expose addEntropy directly)
        node_forge.random.addEntropy(entropy, 0);

        // Digest after adding entropy should differ from the original digest
        const digest3 = pool.digest();
        const bytes3 = digest3.getBytes();
        assert.notStrictEqual(bytes1, bytes3,
            'Digest should change after adding entropy to the pool');

        done();
    });
});