let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[16].update', function(done) {
        // Grab the 16th entropy pool (index 16)
        const pool = node_forge.random.pools[16];
        assert(pool, 'Entropy pool at index 16 should exist');

        // Record the initial entropy (if the property is missing default to 0)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a UTF‑8 string
        const utf8Msg = 'forge-test-entropy';
        pool.update(utf8Msg, 'utf8');

        // After the update the entropy count should have increased
        const afterUtf8Entropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterUtf8Entropy > initialEntropy,
            'Entropy should increase after a UTF‑8 update');

        // Update the pool with a binary string (raw bytes)
        const binaryMsg = '\x00\xff\xab\xcd';
        pool.update(binaryMsg, 'binary');

        // Entropy should increase again
        const finalEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(finalEntropy > afterUtf8Entropy,
            'Entropy should increase after a binary update');

        done();
    });
});