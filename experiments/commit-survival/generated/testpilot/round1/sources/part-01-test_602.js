let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.consoleLogger.f', function(done) {
        // Save original functions to restore later
        const originalPrepareStandard = node_forge.log.prepareStandard;
        const originalConsoleInfo = console.info;

        // Flags and capture variables
        let prepareCalled = false;
        let capturedArgs = null;

        // Stub prepareStandard to set a known standard string
        node_forge.log.prepareStandard = function(message) {
            prepareCalled = true;
            // Simulate what the real function would do
            message.standard = 'STD_MESSAGE';
        };

        // Stub console.info (the handler for level 'info')
        console.info = function(...args) {
            capturedArgs = args;
        };

        // Build a test message
        const testMessage = {
            level: 'info',                 // should map to console.info
            arguments: [42, 'test'],       // arbitrary arguments
            standard: ''                  // will be filled by prepareStandard stub
        };

        // Call the function under test
        try {
            node_forge.log.consoleLogger.f(null, testMessage);
        } finally {
            // Restore original functions regardless of test outcome
            node_forge.log.prepareStandard = originalPrepareStandard;
            console.info = originalConsoleInfo;
        }

        // Assertions
        assert.strictEqual(prepareCalled, true, 'prepareStandard should have been called');
        assert.deepStrictEqual(
            capturedArgs,
            ['STD_MESSAGE', 42, 'test'],
            'console.info should be called with standard message followed by original arguments'
        );

        done();
    });
});