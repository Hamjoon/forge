let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.error', function(done) {
        // Capture console.error output
        const originalConsoleError = console.error;
        let capturedArgs = null;
        console.error = function(...args) {
            capturedArgs = args;
        };

        // Call the function under test
        const category = 'MyCategory';
        const message = 'Something went wrong';
        const extra1 = 'extraInfo';
        const extra2 = 12345;
        node_forge.log.error(category, message, extra1, extra2);

        // Restore original console.error
        console.error = originalConsoleError;

        // Verify that console.error was called
        assert.ok(capturedArgs, 'console.error should have been called');

        // The first argument should be a string that contains the category and message
        const firstArg = capturedArgs[0];
        assert.strictEqual(typeof firstArg, 'string', 'First argument should be a string');
        assert.ok(firstArg.includes(category), `Output should contain category "${category}"`);
        assert.ok(firstArg.includes(message), `Output should contain message "${message}"`);

        // Additional arguments may be appended; ensure they appear in the output
        // Some implementations concatenate args, others pass them separately.
        // We'll check both possibilities.
        const allCaptured = capturedArgs.join(' ');
        assert.ok(allCaptured.includes(extra1), `Output should contain extra argument "${extra1}"`);
        assert.ok(allCaptured.includes(String(extra2)), `Output should contain extra argument "${extra2}"`);

        done();
    });
});