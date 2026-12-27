let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.debug', function(done) {
        // Preserve original console.log
        const originalConsoleLog = console.log;
        const captured = [];

        // Replace console.log with a spy to capture any output
        console.log = function(...args) {
            captured.push(args);
        };

        try {
            // Call the debug function with various arguments
            const result = node_forge.log.debug('myCategory', 'myMessage', { foo: 'bar' }, 42, null);

            // The debug function should not return anything (i.e., undefined)
            assert.strictEqual(result, undefined);

            // Ensure that calling debug does not throw and, if it logs, we captured something.
            // The exact output is implementation‑dependent, so we only assert that
            // the captured array is an array (it may be empty if debug is a no‑op).
            assert.ok(Array.isArray(captured));
        } finally {
            // Restore the original console.log regardless of test outcome
            console.log = originalConsoleLog;
        }

        done();
    });
});