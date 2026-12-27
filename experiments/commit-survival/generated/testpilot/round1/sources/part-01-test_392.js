let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[19].start', function(done) {
        // invoke the start method
        let md = node_forge.random.pools[19].start();

        // check that messageLength is reset to 0
        assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

        // check that fullMessageLength is an array of zeros of the correct length
        // messageLengthSize is defined on the md object; it should be a multiple of 4
        let expectedLength = md.messageLengthSize / 4;
        assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
        assert.strictEqual(md.fullMessageLength.length, expectedLength,
            `fullMessageLength should have length ${expectedLength}`);
        md.fullMessageLength.forEach((val, idx) => {
            assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
        });

        // check that the internal input buffer exists and is empty
        assert.ok(md._input, '_input buffer should exist');
        // forge.util.createBuffer returns an object with a `length()` method
        // but we can also check its internal `data` property if present
        if (typeof md._input.length === 'function') {
            assert.strictEqual(md._input.length(), 0, '_input buffer should be empty');
        } else if (md._input.data) {
            assert.strictEqual(md._input.data.length, 0, '_input buffer data should be empty');
        }

        // verify the initial state constants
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
        assert.ok(md._state, '_state should exist');
        Object.keys(expectedState).forEach(key => {
            assert.strictEqual(md._state[key], expectedState[key],
                `${key} should be ${expectedState[key].toString(16)}`);
        });

        done();
    });
});