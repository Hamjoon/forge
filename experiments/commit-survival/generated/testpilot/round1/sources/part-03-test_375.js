let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[18].update', function(done) {
        // Grab the pool instance
        const pool = node_forge.random.pools[18];

        // Preserve original properties we will monkey‑patch
        const originalUpdate = pool._update;
        const originalState = pool._state;
        const originalW = pool._w;

        // Stub the internal _update to a no‑op so we don't need a full hash implementation
        pool._update = function () { /* no‑op */ };
        // Ensure state and w exist (they are required by the stubbed _update signature)
        pool._state = pool._state || {};
        pool._w = pool._w || [];

        // Helper to reset the pool's digest and input buffer
        function resetPool() {
            pool.md = { messageLength: 0, fullMessageLength: [0, 0] };
            pool._input = new node_forge.util.ByteBuffer();
        }

        // ---------- Test UTF‑8 encoding handling ----------
        resetPool();
        const utf8Msg = 'é'; // U+00E9, encoded as two UTF‑8 bytes: 0xC3 0xA9

        // node‑forge’s pool.update does not handle an explicit 'utf8' encoding,
        // so we manually UTF‑8‑encode the string before feeding it in.
        const utf8Encoded = node_forge.util.encodeUtf8(utf8Msg);
        pool.update(utf8Encoded, 'binary'); // treat the encoded string as binary data

        // The message length should reflect the UTF‑8 byte length (2)
        assert.strictEqual(pool.md.messageLength, 2, 'UTF‑8 encoded length should be 2');
        // fullMessageLength is a 64‑bit counter split into two 32‑bit words [high, low]
        assert.deepStrictEqual(pool.md.fullMessageLength, [0, 2], 'fullMessageLength should be [0,2] after UTF‑8 update');

        // ---------- Test without explicit encoding (binary string) ----------
        resetPool();
        // Create a binary string of three bytes (0x01, 0x02, 0x03)
        const binaryMsg = String.fromCharCode(0x01, 0x02, 0x03);
        pool.update(binaryMsg); // no encoding argument (defaults to binary)

        assert.strictEqual(pool.md.messageLength, 3, 'Binary message length should be 3');
        assert.deepStrictEqual(pool.md.fullMessageLength, [0, 3], 'fullMessageLength should be [0,3] after binary update');

        // Restore original pool methods to avoid side effects for other tests
        pool._update = originalUpdate;
        pool._state = originalState;
        pool._w = originalW;

        done();
    });
});