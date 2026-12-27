/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge'); // use the canonical `forge` name

describe('test node_forge', function () {
  it('test forge.log.addLogger', function (done) {
    // Prepare a mock logger that records calls
    const calls = [];
    const mockLogger = function (level, message) {
      calls.push({ level, message });
    };

    // Add the mock logger
    forge.log.addLogger(mockLogger);

    // Trigger a log entry
    const testMessage = 'unit-test-message';
    forge.log.debug(testMessage);

    // Verify that the logger was invoked correctly
    try {
      assert.strictEqual(calls.length, 1, 'Logger should be called exactly once');
      assert.strictEqual(calls[0].level, 'debug', 'Log level should be "debug"');
      assert.strictEqual(calls[0].message, testMessage, 'Log message should match the emitted message');
    } finally {
      // Clean up: remove the mock logger so it does not affect other tests
      forge.log.removeLogger(mockLogger);
    }

    done();
  });
});