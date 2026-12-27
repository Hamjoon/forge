let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[13].start', function(done) {
        // invoke the start method on the 14th random pool (index 13)
        const md = node_forge.random.pools[13].start();

        // 1. Verify that the message length is reset to zero
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // 2. Verify that fullMessageLength is an array of zeros
        assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        // 3. Verify that the internal input buffer is created and empty
        assert(md._input, '_input buffer should exist');
        // forge.util.createBuffer returns a ByteStringBuffer which has a length() method
        assert.strictEqual(typeof md._input.length, 'function', '_input should have a length() method');
        assert.strictEqual(md._input.length(), 0, '_input buffer should be empty');

        // 4. Verify that the internal state is initialized with the SHA‑256 IV constants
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
        const state = md._state;
        for (const key in expectedState) {
            assert.strictEqual(state[key], expectedState[key],
                `state.${key} should be ${expectedState[key].toString(16)}`);
        }

        done();
    });
});