let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.log.logMessage', function (done) {
        // Save the original logger so we can restore it later
        const originalLogger = node_forge.log.logger;

        // Capture whatever message is passed to the logger
        let capturedMessage = null;

        // The logger object that node‑forge expects usually has a `log` method.
        // Instead of replacing the whole logger (which can break internal
        // expectations), we only stub its `log` method.
        const stubLogger = Object.assign({}, originalLogger);
        stubLogger.log = function (msg) {
            capturedMessage = msg;
        };
        node_forge.log.logger = stubLogger;

        // The message we want to log
        const testMessage = 'unit-test-message';

        // Call the function under test
        node_forge.log.logMessage(testMessage);

        // Verify that the logger received the exact same message
        assert.strictEqual(capturedMessage, testMessage);

        // Restore the original logger to avoid side‑effects for other tests
        node_forge.log.logger = originalLogger;

        done();
    });
});