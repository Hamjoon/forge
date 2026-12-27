let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[18].start', function(done) {
        try {
            // Obtain the start function from the 19th entropy pool (index 18)
            const startFn = node_forge.random.pools[18].start;
            // Ensure the function exists
            assert.strictEqual(typeof startFn, 'function', 'start should be a function');

            // Call the function to initialise the message digest state
            const md = startFn();

            // Verify that the returned object has the expected initial properties
            // 1. messageLength should be reset to 0
            assert.strictEqual(md.messageLength, 0, 'messageLength should be 0 after start');

            // 2. fullMessageLength (and its alias messageLength64) should be an array of zeros
            //    The length is determined by md.messageLengthSize / 4; if undefined, default to 0
            const expectedLength = (md.messageLengthSize ? md.messageLengthSize / 4 : 0);
            assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
            assert.strictEqual(md.fullMessageLength.length, expectedLength,
                `fullMessageLength should have length ${expectedLength}`);

            // All entries should be zero
            md.fullMessageLength.forEach((val, idx) => {
                assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
            });

            // 3. The alias messageLength64 should reference the same array
            assert.strictEqual(md.messageLength64, md.fullMessageLength,
                'messageLength64 should be the same reference as fullMessageLength');

            // 4. The internal buffer _input should be created (forge.util.createBuffer returns a Buffer-like object)
            //    Since _input is not returned, we check that md has a property that looks like a buffer if exposed.
            //    In the actual implementation, _input is not part of the returned object, so we only verify its existence indirectly.
            //    Here we simply ensure that md does not accidentally expose _input.
            assert.strictEqual(md._input, undefined, '_input should not be exposed on the returned object');

            // If all assertions pass, the test succeeds
            done();
        } catch (err) {
            done(err);
        }
    });
});