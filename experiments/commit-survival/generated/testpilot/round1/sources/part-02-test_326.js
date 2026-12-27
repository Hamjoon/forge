let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[3].update', function(done) {
        const pool = node_forge.random.pools[3];

        // Capture the initial state of the digest.
        const initialMsgLen = pool.md.messageLength;
        const initialFull = pool.md.fullMessageLength.slice();

        // Use a string that contains multibyte UTF‑8 characters.
        const testStr = 'hello世界';
        const encoded = node_forge.util.encodeUtf8(testStr);
        const expectedLen = encoded.length; // number of bytes after UTF‑8 encoding

        // Perform the update with explicit UTF‑8 encoding.
        // `pool.update` returns the pool itself, not the MD object, so we read the MD after the call.
        pool.update(testStr, 'utf8');
        const md = pool.md;   // <-- get the underlying message‑digest object

        // Verify that the message length was increased by the encoded byte length.
        assert.strictEqual(
            md.messageLength,
            initialMsgLen + expectedLen,
            'messageLength should increase by the number of UTF‑8 bytes added'
        );

        // Re‑compute the expected fullMessageLength using the same algorithm as the implementation.
        let len = [(expectedLen / 0x100000000) >>> 0, expectedLen >>> 0];
        const expectedFull = initialFull.slice();
        for (let i = expectedFull.length - 1; i >= 0; --i) {
            expectedFull[i] += len[1];
            len[1] = len[0] + ((expectedFull[i] / 0x100000000) >>> 0);
            expectedFull[i] = expectedFull[i] >>> 0;
            len[0] = ((len[1] / 0x100000000) >>> 0);
        }

        // Verify that the fullMessageLength array matches the expected value.
        assert.deepStrictEqual(
            md.fullMessageLength,
            expectedFull,
            'fullMessageLength should be updated correctly with carry handling'
        );

        done();
    });
});