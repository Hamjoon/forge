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

        // 3. Verify the internal input buffer exists and is initially empty
        // In recent versions of node‑forge the internal buffer is a ByteStringBuffer
        // which exposes a .length() method (not a .length property) and a .bytes() method.
        assert(md._input && typeof md._input === 'object',
            'md._input should be an object');

        // Check that the buffer is empty
        if (typeof md._input.length === 'function') {
            // Newer forge versions expose length() as a function
            assert.strictEqual(md._input.length(), 0, 'md._input length should be 0');
        } else if (typeof md._input.length === 'number') {
            // Older versions expose a .length property
            assert.strictEqual(md._input.length, 0, 'md._input length should be 0');
        } else if (typeof md._input.bytes === 'function') {
            // Fallback – check the byte string representation
            assert.strictEqual(md._input.bytes(), '', 'md._input should be empty');
        } else {
            // If none of the above apply, fail the test – this means the internal API changed.
            assert.fail('Unable to determine md._input emptiness');
        }

        // 4. Verify the internal state is initialized to the SHA‑256 constants
        // Depending on the forge version, the state may be stored as an object with
        // keys h0‑h7 or as an array of eight 32‑bit words.
        const expectedState = [
            0x6A09E667,
            0xBB67AE85,
            0x3C6EF372,
            0xA54FF53A,
            0x510E527F,
            0x9B05688C,
            0x1F83D9AB,
            0x5BE0CD19
        ];

        if (Array.isArray(md._state)) {
            // State is an array – compare each element.
            md._state.forEach((val, idx) => {
                assert.strictEqual(val, expectedState[idx],
                    `md._state[${idx}] should be ${expectedState[idx].toString(16)}`);
            });
        } else {
            // State is an object with h0‑h7 properties.
            const keys = ['h0','h1','h2','h3','h4','h5','h6','h7'];
            keys.forEach((key, idx) => {
                assert.strictEqual(md._state[key], expectedState[idx],
                    `${key} should be initialized to ${expectedState[idx].toString(16)}`);
            });
        }

        done();
    });
});