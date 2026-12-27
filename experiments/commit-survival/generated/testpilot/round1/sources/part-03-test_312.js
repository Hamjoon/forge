let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[6].update', function(done) {
        // Grab the 7th entropy pool (index 6)
        const pool = node_forge.random.pools[6];
        assert(pool, 'Pool at index 6 should exist');

        // Helper to get the current messageLength (defaults to 0 if not set yet)
        const getMessageLength = () => (pool.md && typeof pool.md.messageLength === 'number')
            ? pool.md.messageLength
            : 0;

        // ---- Test with UTF-8 encoding ----
        const initialLength = getMessageLength();
        const msgUtf8 = 'hello';
        const returnedMdUtf8 = pool.update(msgUtf8, 'utf8');

        // The function should return the internal md object
        assert.strictEqual(returnedMdUtf8, pool.md, 'update should return the md object');

        // Encode the message the same way forge does and compute expected length
        const encodedUtf8 = node_forge.util.encodeUtf8(msgUtf8);
        const expectedLengthUtf8 = initialLength + encodedUtf8.length;

        // Verify that the messageLength was incremented correctly
        assert.strictEqual(pool.md.messageLength, expectedLengthUtf8,
            'messageLength should be incremented by the UTF‑8 encoded byte length');

        // ---- Test without specifying an encoding (no UTF‑8 conversion) ----
        const beforeNoEnc = getMessageLength();
        const msgNoEnc = 'world';
        const returnedMdNoEnc = pool.update(msgNoEnc); // encoding omitted

        assert.strictEqual(returnedMdNoEnc, pool.md, 'update should still return the md object');

        // When no encoding is given, the raw string length is used
        const expectedLengthNoEnc = beforeNoEnc + msgNoEnc.length;
        assert.strictEqual(pool.md.messageLength, expectedLengthNoEnc,
            'messageLength should be incremented by the raw string length when no encoding is provided');

        done();
    });
});