let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[31].start', function(done) {
        // Get the pool at index 31 and start it
        const pool = node_forge.random.pools[31];
        const md = pool.start();

        // The pool returns a SHA‑256 message‑digest object that still needs to be
        // started before its internal buffers are created.
        md.start();

        // md should be an object
        assert(md, 'md should be defined');

        // messageLength should be reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // fullMessageLength should be an array of zeros
        assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        md.fullMessageLength.forEach((v, i) => {
            assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
        });

        // _input should be a forge buffer (has putByte method)
        assert(md._input, '_input should be defined');
        assert.strictEqual(typeof md._input.putByte, 'function', '_input should be a forge buffer');

        // _state should contain the correct initial SHA‑256 values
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
                `${key} should be ${expectedState[key].toString(16)}`);
        }

        done();
    });
});