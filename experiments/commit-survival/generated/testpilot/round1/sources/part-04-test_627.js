let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.log.logMessage', function(done) {
    const log = node_forge.log;

    // Preserve original state (if any) so we can restore it later
    const originalLoggers = Array.isArray(log.sLoggers) ? log.sLoggers.slice() : [];
    const originalLevelInfo = log.sLevelInfo ? Object.assign({}, log.sLevelInfo) : {};
    const originalNoLevelCheck = log.NO_LEVEL_CHECK;

    // Set up a clean environment
    log.sLoggers = [];
    log.sLevelInfo = {
      debug: { index: 3 },
      info:  { index: 2 },
      warn:  { index: 1 },
      error: { index: 0 }
    };
    // Use a simple bit flag for NO_LEVEL_CHECK
    log.NO_LEVEL_CHECK = 0x01;

    // Helper to capture calls
    const calls = [];

    // Logger that respects level checking
    const logger1 = {
      level: 'info',
      flags: 0,
      f: function(logger, message) {
        calls.push({ logger: 'logger1', message });
      }
    };

    // Logger that bypasses level checking (NO_LEVEL_CHECK flag)
    const logger2 = {
      level: 'debug', // level is irrelevant when NO_LEVEL_CHECK is set
      flags: log.NO_LEVEL_CHECK,
      f: function(message) {
        calls.push({ logger: 'logger2', message });
      }
    };

    // Register the loggers
    log.sLoggers.push(logger1, logger2);

    // -------------------------------------------------------------------------
    // Test case 1: message level 'warn' (index 1)
    //   - logger1 (level 'info', index 2) should receive it (1 <= 2)
    //   - logger2 should always receive it because of NO_LEVEL_CHECK
    // -------------------------------------------------------------------------
    const msgWarn = { level: 'warn', text: 'warning message' };
    log.logMessage(msgWarn);

    assert.strictEqual(calls.length, 2, 'Both loggers should have been called');
    assert.strictEqual(calls[0].logger, 'logger1', 'First call should be from logger1');
    assert.strictEqual(calls[0].message, msgWarn, 'Logger1 should receive the correct message');
    assert.strictEqual(calls[1].logger, 'logger2', 'Second call should be from logger2');
    assert.strictEqual(calls[1].message, msgWarn, 'Logger2 should receive the correct message');

    // -------------------------------------------------------------------------
    // Test case 2: message level 'debug' (index 3)
    //   - logger1 (level 'info', index 2) should NOT receive it (3 <= 2 is false)
    //   - logger2 should still receive it because of NO_LEVEL_CHECK
    // -------------------------------------------------------------------------
    calls.length = 0; // reset captured calls
    const msgDebug = { level: 'debug', text: 'debug message' };
    log.logMessage(msgDebug);

    assert.strictEqual(calls.length, 1, 'Only logger2 should have been called');
    assert.strictEqual(calls[0].logger, 'logger2', 'The call should be from logger2');
    assert.strictEqual(calls[0].message, msgDebug, 'Logger2 should receive the correct message');

    // Restore original state to avoid side‑effects for other tests
    log.sLoggers = originalLoggers;
    log.sLevelInfo = originalLevelInfo;
    log.NO_LEVEL_CHECK = originalNoLevelCheck;

    done();
  });
});