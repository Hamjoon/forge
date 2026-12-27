let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[26].start', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[26];
        assert(pool, 'Pool 26 should exist');

        // Call the start method
        const md = pool.start();

        // Verify basic properties set by start()
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // md.messageLengthSize should be defined by the implementation (usually 64)
        const int32s = md.messageLengthSize / 4;
        assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(md.fullMessageLength.length, int32s,
            `fullMessageLength should have length ${int32s}`);

        // All entries in fullMessageLength should be zero
        md.fullMessageLength.forEach((v, i) => {
            assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
        });

        // _input should be a forge ByteStringBuffer instance
        const ByteStringBuffer = node_forge.util.ByteStringBuffer;
        assert(
            md._input && md._input instanceof ByteStringBuffer,
            '_input should be a forge ByteStringBuffer instance'
        );

        // Verify the initial state values
        const expectedState = {
            h0: 0x6A09E667,
            h1: 0xBB67AE85,
            h2: 0x3C6EF372,
            h3: 0xA54FF53A,
            h4: 0x510E527F,
            h5: 0x9B05688C,
            h6: 0x1F83D9AB,
            h7: 0x5BE0CD19
        };
        for (const key in expectedState) {
            assert.strictEqual(md._state[key], expectedState[key],
                `${key} should match the expected initial value`);
        }

        done();
    });
});