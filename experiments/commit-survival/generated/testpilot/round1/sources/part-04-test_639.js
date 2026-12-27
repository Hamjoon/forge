const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');   // <-- use the proper variable name

describe('test node_forge', function () {
  it('test node-forge.log.addLogger', function (done) {
    // Capture log messages in this array
    const captured = [];

    // Minimal logger implementation expected by node‑forge
    const logger = {
      debug: function (msg) { captured.push({ level: 'debug', msg }); },
      info: function (msg) { captured.push({ level: 'info', msg }); },
      warning: function (msg) { captured.push({ level: 'warning', msg }); },
      error: function (msg) { captured.push({ level: 'error', msg }); }
    };

    // Register the logger with the correct forge.log object
    forge.log.addLogger(logger);

    // Emit a log entry
    const testMessage = 'unit-test-message';
    forge.log.info(testMessage);

    // Verify that our logger received the message
    assert.strictEqual(captured.length, 1, 'Logger should have received exactly one message');
    assert.strictEqual(captured[0].level, 'info', 'Logged level should be "info"');
    assert.strictEqual(captured[0].msg, testMessage, 'Logged message should match the emitted message');

    // Clean up – remove our logger so it doesn’t affect other tests
    // (node‑forge does not expose a direct remove, so we reset the logger list)
    forge.log.clearLoggers?.();   // works if clearLoggers exists; otherwise ignore

    done();
  });
});