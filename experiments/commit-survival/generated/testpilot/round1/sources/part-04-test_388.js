let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[17].update', function(done) {
        const pool = node_forge.random.pools[17];
        // Ensure the pool exists
        assert(pool, 'Pool 17 should exist');

        // Helper to get the current entropy length (different versions expose it differently)
        const getEntropyLength = () => {
            if (Array.isArray(pool.entropy)) {
                return pool.entropy.length;
            }
            if (typeof pool.entropyLength === 'number') {
                return pool.entropyLength;
            }
            // Fallback – if the internal representation changes, treat as 0
            return 0;
        };

        // Record initial length
        const initialLen = getEntropyLength();

        // Update with a UTF‑8 string
        pool.update('hello', 'utf8');
        const afterUtf8Len = getEntropyLength();
        assert(afterUtf8Len > initialLen, 'Entropy length should increase after UTF‑8 update');

        // Update with a hex string and verify the exact number of bytes added
        const hexStr = 'deadbeef'; // 4 bytes when decoded from hex
        const beforeHexLen = getEntropyLength();
        pool.update(hexStr, 'hex');
        const afterHexLen = getEntropyLength();
        assert.strictEqual(afterHexLen - beforeHexLen, 4, 'Hex update should add exactly 4 bytes of entropy');

        done();
    });
});