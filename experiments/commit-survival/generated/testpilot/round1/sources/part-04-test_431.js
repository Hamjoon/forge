let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[25].update', function(done) {
        // Grab the pool we want to test
        const pool = node_forge.random.pools[25];

        // Reset the internal state so the test is deterministic
        pool.md.messageLength = 0;
        pool.md.fullMessageLength = [0, 0];
        // Replace the input buffer with a fresh one
        pool._input = new node_forge.util.ByteBuffer();

        // ---- Test without specifying an encoding (raw bytes) ----
        const rawMsg = "\x01\x02\x03"; // 3 bytes
        const mdAfterRaw = pool.update(rawMsg);
        // Expect the message length to have increased by 3
        assert.strictEqual(mdAfterRaw.messageLength, 3);
        // fullMessageLength is a 2‑element array: [high32, low32]
        assert.deepStrictEqual(mdAfterRaw.fullMessageLength, [0, 3]);

        // ---- Test with UTF‑8 encoding (multibyte character) ----
        const utf8Msg = "é"; // U+00E9, encoded as two UTF‑8 bytes (0xC3 0xA9)
        const mdAfterUtf8 = pool.update(utf8Msg, 'utf8');
        // Total length should now be 3 (previous) + 2 (utf8 encoded) = 5
        assert.strictEqual(mdAfterUtf8.messageLength, 5);
        // The low 32‑bit part should be 5, high part still 0
        assert.deepStrictEqual(mdAfterUtf8.fullMessageLength, [0, 5]);

        done();
    });
});