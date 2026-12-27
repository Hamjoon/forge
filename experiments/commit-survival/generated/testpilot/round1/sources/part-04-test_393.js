let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the full forge namespace

describe('test node_forge', function() {
    it('test node-forge.random.pools[17].update', function(done) {
        const pool = forge.random.pools[17];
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

        // ---- UTF‑8 update -------------------------------------------------
        // forge.random pools expect a binary string (raw bytes). Convert the
        // UTF‑8 text to a binary string first.
        const utf8Bytes = forge.util.encodeUtf8('hello');
        pool.update(utf8Bytes);
        const afterUtf8Len = getEntropyLength();
        assert(
            afterUtf8Len > initialLen,
            'Entropy length should increase after UTF‑8 update'
        );

        // ---- Hex update ---------------------------------------------------
        // Convert the hex representation to raw bytes before updating.
        const hexStr = 'deadbeef'; // 4 bytes when decoded from hex
        const hexBytes = forge.util.hexToBytes(hexStr);
        const beforeHexLen = getEntropyLength();
        pool.update(hexBytes);
        const afterHexLen = getEntropyLength();
        assert.strictEqual(
            afterHexLen - beforeHexLen,
            4,
            'Hex update should add exactly 4 bytes of entropy'
        );

        done();
    });
});