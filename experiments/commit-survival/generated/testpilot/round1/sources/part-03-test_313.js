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
        // No need to check the return value – pool.update does not return the md object
        pool.update(msgUtf8, 'utf8');

        // Encode the message the same way forge does and compute expected length
        const encodedUtf8 = node_forge.util.encodeUtf8(msgUtf8);
        const expectedLengthUtf8 = initialLength + encodedUtf8.length;

        // Verify that the messageLength was incremented correctly
        assert.strictEqual(pool.md.messageLength, expectedLengthUtf8,
            'messageLength should be incremented by the UTF‑8 encoded byte length');

        // ---- Test without specifying an encoding (no UTF‑8 conversion) ----
        const beforeNoEnc = getMessageLength();
        const msgNoEnc = 'world';
        // Again, ignore the return value
        pool.update(msgNoEnc); // encoding omitted

        // When no encoding is given, the raw string length is used
        const expectedLengthNoEnc = beforeNoEnc + msgNoEnc.length;
        assert.strictEqual(pool.md.messageLength, expectedLengthNoEnc,
            'messageLength should be incremented by the raw string length when no encoding is provided');

        done();
    });
});