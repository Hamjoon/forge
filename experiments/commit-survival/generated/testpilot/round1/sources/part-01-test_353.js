let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[11].start', function(done) {
        // invoke the start method
        const md = node_forge.random.pools[11].start();

        // md.messageLength should be reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // md.messageLengthSize should be defined (SHA‑256 uses 64 bits)
        assert.ok(typeof md.messageLengthSize === 'number', 'messageLengthSize should be a number');

        // The fullMessageLength (and its alias messageLength64) should be an array of zeros
        const expectedLength = md.messageLengthSize / 4; // number of 32‑bit words
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(md.fullMessageLength.length, expectedLength,
            `fullMessageLength should have length ${expectedLength}`);
        assert.deepStrictEqual(md.fullMessageLength, new Array(expectedLength).fill(0),
            'fullMessageLength should be all zeros');

        // messageLength64 should be the same reference as fullMessageLength
        assert.strictEqual(md.fullMessageLength, md.messageLength64,
            'messageLength64 should reference the same array as fullMessageLength');

        // The returned object should also expose the initial state values (h0‑h7)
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
        // The internal state is not attached to md, but many forge hash objects expose it via md._state
        // Guard against the implementation detail being absent.
        if (md._state) {
            assert.deepStrictEqual(md._state, expectedState, 'initial state values should match SHA‑256 constants');
        }

        done();
    });
});