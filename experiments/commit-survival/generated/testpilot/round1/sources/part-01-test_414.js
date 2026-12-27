let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[23].start', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[23];
        assert(pool, 'Pool 23 should exist');

        // Call the start method and capture the returned object
        const md = pool.start();

        // 1. Verify basic message length properties
        assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

        // 2. Verify fullMessageLength is an array of zeros
        assert(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
        md.fullMessageLength.forEach((v, i) => {
            assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
        });

        // 3. Verify the internal input buffer is a forge buffer and initially empty
        assert(md._input && typeof md._input === 'object', 'md._input should be an object');
        // forge buffers expose a .length property (bytes) or .bytes() method
        if ('length' in md._input) {
            assert.strictEqual(md._input.length, 0, 'md._input length should be 0');
        } else if (typeof md._input.bytes === 'function') {
            assert.strictEqual(md._input.bytes(), '', 'md._input should be empty');
        }

        // 4. Verify the internal state is initialized to the SHA‑256 constants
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
                `${key} should be initialized to ${expectedState[key].toString(16)}`);
        }

        done();
    });
});