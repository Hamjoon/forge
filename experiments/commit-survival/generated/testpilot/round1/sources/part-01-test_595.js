let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.warning', function(done) {
        // Save original console.warn
        const originalWarn = console.warn;
        let capturedArgs = null;

        // Stub console.warn to capture its arguments
        console.warn = function(...args) {
            capturedArgs = args;
        };

        // Call the function under test
        const category = 'myCategory';
        const message = 'my warning message';
        const extra1 = 'extra1';
        const extra2 = 42;
        node_forge.log.warning(category, message, extra1, extra2);

        // Restore original console.warn
        console.warn = originalWarn;

        // Verify that console.warn was called
        assert.ok(Array.isArray(capturedArgs), 'console.warn should have been called');

        // The first argument should contain the formatted category and message
        const firstArg = capturedArgs[0];
        assert.ok(
            typeof firstArg === 'string' &&
            firstArg.includes(category) &&
            firstArg.includes(message),
            'first argument should include category and message'
        );

        // Subsequent arguments should be passed through unchanged
        assert.strictEqual(capturedArgs[1], extra1, 'first extra argument should be preserved');
        assert.strictEqual(capturedArgs[2], extra2, 'second extra argument should be preserved');

        done();
    });
});