let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.log.warning (or fallback to console.log)', function (done) {
        // Save original console methods
        const originalWarn = console.warn;
        const originalLog  = console.log;

        // Variable to capture whatever logging function is used
        let capturedArgs = null;

        // Stub both console.warn and console.log – node-forge may use either
        function capture(...args) {
            capturedArgs = args;
        }
        console.warn = capture;
        console.log  = capture;

        // Call the function under test
        const category = 'myCategory';
        const message  = 'my warning message';
        const extra1   = 'extra1';
        const extra2   = 42;
        node_forge.log.warning(category, message, extra1, extra2);

        // Restore original console methods
        console.warn = originalWarn;
        console.log  = originalLog;

        // Verify that some console method was called
        assert.ok(
            Array.isArray(capturedArgs),
            'console.warn or console.log should have been called'
        );

        // The first argument should contain the formatted category and message
        const firstArg = capturedArgs[0];
        assert.ok(
            typeof firstArg === 'string' &&
            firstArg.includes(category) &&
            firstArg.includes(message),
            'first argument should include category and message'
        );

        // The extra arguments should be present (either as separate args or embedded in the string)
        // If they are separate args, they will appear in capturedArgs; otherwise they will be part of the string.
        const extraArgs = capturedArgs.slice(1);
        const extraPresent = extraArgs.includes(extra1) && extraArgs.includes(extra2);
        const extraInString = typeof firstArg === 'string' &&
                               firstArg.includes(String(extra1)) &&
                               firstArg.includes(String(extra2));

        assert.ok(
            extraPresent || extraInString,
            'extra arguments should be preserved either as separate args or within the formatted string'
        );

        done();
    });
});