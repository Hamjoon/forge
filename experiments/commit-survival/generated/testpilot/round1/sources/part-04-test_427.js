let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[24].start', function(done) {
        try {
            // Get the 24th random pool and start it
            const pool = node_forge.random.pools[24];
            const md = pool.start();

            // The pool returns a message‑digest object that still needs to be
            // initialized.  Calling `md.start()` sets up the internal buffers
            // (including `_input`) and state.
            md.start();

            // Verify basic properties are initialized correctly
            assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

            // fullMessageLength and messageLength64 should reference the same array
            assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
            assert.strictEqual(md.fullMessageLength, md.messageLength64,
                'fullMessageLength and messageLength64 should be the same reference');

            // The length of the fullMessageLength array should be messageLengthSize / 4
            const expectedLength = md.messageLengthSize / 4;
            assert.strictEqual(md.fullMessageLength.length, expectedLength,
                'fullMessageLength array length mismatch');

            // All entries in the fullMessageLength array should be zero
            md.fullMessageLength.forEach((v, i) => {
                assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
            });

            // _input should be a forge buffer (has a toHex method)
            assert.ok(md._input, '_input should exist');
            assert.strictEqual(typeof md._input.toHex, 'function', '_input should be a forge buffer');

            // Verify the initial state constants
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
            assert.deepStrictEqual(md._state, expectedState, 'Initial state values are incorrect');

            done();
        } catch (err) {
            done(err);
        }
    });
});