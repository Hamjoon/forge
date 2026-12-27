let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.log.error', function (done) {
        // Capture console.error *or* console.log output (node-forge may use either)
        const originalConsoleError = console.error;
        const originalConsoleLog   = console.log;

        let capturedArgs = null;   // will hold the arguments passed to the logging function
        let capturedFn   = null;   // which function (error or log) was actually called

        // Override both console.error and console.log – whichever is used will store the args
        console.error = function (...args) {
            capturedArgs = args;
            capturedFn   = 'error';
        };
        console.log = function (...args) {
            // Only capture if console.error hasn't already been called
            if (!capturedArgs) {
                capturedArgs = args;
                capturedFn   = 'log';
            }
        };

        // Call the function under test
        const category = 'MyCategory';
        const message  = 'Something went wrong';
        const extra1   = 'extraInfo';
        const extra2   = 12345;
        node_forge.log.error(category, message, extra1, extra2);

        // Restore original console functions
        console.error = originalConsoleError;
        console.log   = originalConsoleLog;

        // Verify that a logging function was called
        assert.ok(capturedArgs, 'console.error or console.log should have been called');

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