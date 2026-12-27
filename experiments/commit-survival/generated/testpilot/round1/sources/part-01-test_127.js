let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.start', function(done) {
        // Create a dummy mode that records the options it receives.
        let receivedOpts = null;
        const dummyMode = {
            start: function(opts) {
                receivedOpts = opts;
            }
        };

        // Instantiate a BlockCipher with a placeholder mode name.
        // The second argument is the decrypt flag (false = encrypt mode).
        const bc = new node_forge.cipher.BlockCipher('dummy', false);

        // Manually inject our dummy mode – BlockCipher expects a mode name and
        // looks it up internally, so we replace the resolved mode here.
        bc._mode = dummyMode;

        // Prepare a custom output buffer and some extra option.
        const customOut = node_forge.util.createBuffer('output');
        const options = { output: customOut, foo: 'bar' };

        // Call the start method under test.
        bc.start(options);

        // Verify internal state was set correctly.
        assert.strictEqual(bc._decrypt, false, 'decrypt flag should be false');
        assert.strictEqual(bc._finish, false, '_finish should be false after start');
        assert.ok(bc._input, '_input buffer should be created');
        assert.strictEqual(bc.output, customOut, 'output should be the buffer passed in options');

        // Ensure the original options object was not mutated (except for output which is allowed).
        assert.strictEqual(options.decrypt, undefined, 'original options should not gain a decrypt property');
        assert.strictEqual(options.foo, 'bar', 'original options should retain other properties');

        // Verify that the mode.start received a copy of the options with the added decrypt flag.
        assert.ok(receivedOpts, 'mode.start should have been called with options');
        assert.strictEqual(receivedOpts.foo, 'bar', 'mode.start should receive copied foo property');
        assert.strictEqual(receivedOpts.decrypt, false, 'mode.start should receive the decrypt flag');
        // The mode should not receive the output buffer (the cipher handles output itself).
        assert.strictEqual(receivedOpts.output, undefined, 'mode.start should not receive output property');

        done();
    });
});