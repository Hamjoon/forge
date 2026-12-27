let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.addLogger', function(done) {
        // Capture log messages in this array
        const captured = [];

        // Minimal logger implementation expected by node-forge
        const logger = {
            debug: function(msg) { captured.push({ level: 'debug', msg }); },
            info: function(msg) { captured.push({ level: 'info', msg }); },
            warning: function(msg) { captured.push({ level: 'warning', msg }); },
            error: function(msg) { captured.push({ level: 'error', msg }); }
        };

        // Register the logger
        node_forge.log.addLogger(logger);

        // Emit a log entry
        const testMessage = 'unit-test-message';
        node_forge.log.info(testMessage);

        // Verify that our logger received the message
        assert.strictEqual(captured.length, 1, 'Logger should have received exactly one message');
        assert.strictEqual(captured[0].level, 'info', 'Logged level should be "info"');
        assert.strictEqual(captured[0].msg, testMessage, 'Logged message should match the emitted message');

        done();
    });
});