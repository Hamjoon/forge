let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.addLogger', function(done) {
        // Prepare a mock logger that records calls
        const calls = [];
        const mockLogger = function(level, message) {
            calls.push({ level, message });
        };

        // Add the mock logger
        node_forge.log.addLogger(mockLogger);

        // Trigger a log entry
        const testMessage = 'unit-test-message';
        node_forge.log.debug(testMessage);

        // Verify that the logger was invoked correctly
        try {
            assert.strictEqual(calls.length, 1, 'Logger should be called exactly once');
            assert.strictEqual(calls[0].level, 'debug', 'Log level should be "debug"');
            assert.strictEqual(calls[0].message, testMessage, 'Log message should match the emitted message');
        } finally {
            // Clean up: remove the mock logger so it does not affect other tests
            node_forge.log.removeLogger(mockLogger);
        }

        done();
    });
});