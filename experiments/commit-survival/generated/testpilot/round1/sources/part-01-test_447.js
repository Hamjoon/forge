let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[28].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[28];
        assert(pool, 'Pool 28 should exist');

        // Record the initial seed length (seed is a ByteStringBuffer, use .length property)
        const initialLength = pool.seed.length;

        // Update the pool with a UTF‑8 string
        const utf8Msg = 'hello world';
        pool.update(utf8Msg, 'utf8');

        // Verify that the seed length grew
        const afterUtf8Length = pool.seed.length;
        assert(afterUtf8Length > initialLength, 'Seed length should increase after UTF‑8 update');

        // Update the pool with a hex‑encoded string
        const hexMsg = 'deadbeef'; // 4 bytes when decoded from hex
        const lengthBeforeHex = pool.seed.length;
        pool.update(hexMsg, 'hex');

        // Verify that the seed length increased by the correct number of bytes
        const lengthAfterHex = pool.seed.length;
        const expectedIncrease = hexMsg.length / 2; // each two hex chars = 1 byte
        assert.strictEqual(
            lengthAfterHex,
            lengthBeforeHex + expectedIncrease,
            'Seed length should increase correctly for hex encoding'
        );

        done();
    });
});