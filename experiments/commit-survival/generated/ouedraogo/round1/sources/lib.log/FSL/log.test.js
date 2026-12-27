// Mocha test suite for lib/log.js (node-forge)
// ------------------------------------------------
// Import the module under test and Node's built‑in assert.
const assert = require('assert');
const log = require('node-forge/lib/log');

describe('node-forge log module', function () {
  // Helper to create a fresh spy logger for each test.
  function createSpyLogger(initialLevel = 'none') {
    const captured = [];
    const logger = log.makeLogger(function (logger, message) {
      captured.push(message);
    });
    // Ensure the logger starts at the desired level.
    log.setLevel(logger, initialLevel);
    // Register it so that logMessage will dispatch to it.
    log.addLogger(logger);
    return {logger, captured};
  }

  // -----------------------------------------------------------------
  // 1. makeLogger – basic structure
  // -----------------------------------------------------------------
  it('makeLogger creates a logger with default flags and level "none"', function () {
    const logger = log.makeLogger(() => {});
    assert.strictEqual(logger.flags, 0, 'flags should be 0');
    assert.strictEqual(logger.level, 'none', 'default level should be "none"');
  });

  // -----------------------------------------------------------------
  // 2. setLevel – valid and invalid levels
  // -----------------------------------------------------------------
  it('setLevel accepts a valid level and updates the logger', function () {
    const {logger} = createSpyLogger();
    const ok = log.setLevel(logger, 'info');
    assert.strictEqual(ok, true, 'setLevel should return true for a valid level');
    assert.strictEqual(logger.level, 'info');
  });

  it('setLevel returns false for an invalid level and leaves level unchanged', function () {
    const {logger} = createSpyLogger('warning');
    const ok = log.setLevel(logger, 'invalid-level');
    assert.strictEqual(ok, false, 'setLevel should return false for invalid level');
    assert.strictEqual(logger.level, 'warning', 'original level should be unchanged');
  });

  // -----------------------------------------------------------------
  // 3. lock – prevents further level changes
  // -----------------------------------------------------------------
  it('lock prevents setLevel from changing the logger level', function () {
    const {logger} = createSpyLogger('error');
    log.lock(logger); // lock the logger
    const ok = log.setLevel(logger, 'debug');
    assert.strictEqual(ok, false, 'setLevel should fail when logger is locked');
    assert.strictEqual(logger.level, 'error', 'level should remain the original value');
  });

  it('unlock (lock with false) allows level changes again', function () {
    const {logger} = createSpyLogger('error');
    log.lock(logger);               // lock
    log.lock(logger, false);        // unlock
    const ok = log.setLevel(logger, 'debug');
    assert.strictEqual(ok, true);
    assert.strictEqual(logger.level, 'debug');
  });

  // -----------------------------------------------------------------
  // 4. prepareStandard – builds the standard string
  // -----------------------------------------------------------------
  it('prepareStandard adds a correctly formatted standard property', function () {
    const msg = {
      level: 'info',
      category: 'myCat',
      message: 'hello world'
    };
    log.prepareStandard(msg);
    // Expected: "INFO [myCat] hello world"
    assert.strictEqual(
      msg.standard,
      'INFO [myCat] hello world',
      'standard string should match expected format'
    );
  });

  // -----------------------------------------------------------------
  // 5. prepareFull – interpolates % placeholders
  // -----------------------------------------------------------------
  it('prepareFull interpolates arguments using forge.util.format', function () {
    const msg = {
      level: 'debug',
      category: 'test',
      message: 'Hello %s %d',
      arguments: ['World', 42]
    };
    log.prepareFull(msg);
    assert.strictEqual(msg.full, 'Hello World 42');
  });

  // -----------------------------------------------------------------
  // 6. prepareStandardFull – currently mirrors prepareStandard
  // -----------------------------------------------------------------
  it('prepareStandardFull creates a standardFull property equal to standard', function () {
    const msg = {
      level: 'warning',
      category: 'categ',
      message: 'msg text'
    };
    log.prepareStandardFull(msg);
    // standardFull should be defined and equal to the generated standard string
    assert.ok('standardFull' in msg);
    assert.strictEqual(msg.standardFull, 'WARNING [categ] msg text');
  });

  // -----------------------------------------------------------------
  // 7. logMessage – level filtering works
  // -----------------------------------------------------------------
  it('logMessage only forwards messages at or above the logger level', function () {
    const {logger, captured} = createSpyLogger('warning'); // accepts error & warning
    // This should be logged (error is more severe than warning)
    log.error('cat1', 'error happened');
    // This should NOT be logged (info is less severe than warning)
    log.info('cat1', 'just info');
    // Verify captured messages
    assert.strictEqual(captured.length, 1, 'only one message should be captured');
    assert.strictEqual(captured[0].level, 'error');
    assert.strictEqual(captured[0].category, 'cat1');
    assert.strictEqual(captured[0].message, 'error happened');
  });

  // -----------------------------------------------------------------
  // 8. NO_LEVEL_CHECK flag bypasses level filtering
  // -----------------------------------------------------------------
  it('logger with NO_LEVEL_CHECK receives all messages regardless of level', function () {
    const {logger, captured} = createSpyLogger('none'); // normally receives nothing
    // Enable the NO_LEVEL_CHECK flag
    logger.flags |= log.NO_LEVEL_CHECK;
    // Emit messages of various levels
    log.debug('cat', 'debug msg');
    log.info('cat', 'info msg');
    log.error('cat', 'error msg');
    // All three should be captured
    assert.strictEqual(captured.length, 3);
    const levels = captured.map(m => m.level);
    assert.deepStrictEqual(levels, ['debug', 'info', 'error']);
  });

  // -----------------------------------------------------------------
  // 9. makeLogger + setLevel interaction
  // -----------------------------------------------------------------
  it('makeLogger creates a logger that can be configured and used by logMessage', function () {
    const {logger, captured} = createSpyLogger(); // starts at 'none'
    // Change level to allow 'info' messages
    const ok = log.setLevel(logger, 'info');
    assert.strictEqual(ok, true);
    // Emit an info message – should be captured
    log.info('catX', 'info payload');
    assert.strictEqual(captured.length, 1);
    assert.strictEqual(captured[0].level, 'info');
    assert.strictEqual(captured[0].category, 'catX');
    assert.strictEqual(captured[0].message, 'info payload');
  });

  // -----------------------------------------------------------------
  // 10. Adding multiple loggers – each receives the message according to its own level
  // -----------------------------------------------------------------
  it('multiple loggers receive messages according to their individual levels', function () {
    // Logger A – level warning
    const spyA = createSpyLogger('warning');
    // Logger B – level debug
    const spyB = createSpyLogger('debug');

    // Emit a warning (should reach both) and an info (only B)
    log.warning('cat', 'first warning');
    log.info('cat', 'second info');

    // Verify Logger A captured only the warning
    assert.strictEqual(spyA.captured.length, 1);
    assert.strictEqual(spyA.captured[0].level, 'warning');

    // Verify Logger B captured both messages
    assert.strictEqual(spyB.captured.length, 2);
    assert.strictEqual(spyB.captured[0].level, 'warning');
    assert.strictEqual(spyB.captured[1].level, 'info');
  });

  // -----------------------------------------------------------------
  // 11. consoleLogger existence (sanity check – should be defined on environments with console)
  // -----------------------------------------------------------------
  it('exposes consoleLogger when a console is available', function () {
    // The module sets consoleLogger only when a real console exists.
    // In Node, console is present, so we expect a non‑null value.
    assert.ok('consoleLogger' in log);
    // It may be null in some test environments, but the property must exist.
    // When present, it should have the expected shape.
    if (log.consoleLogger) {
      assert.ok(typeof log.consoleLogger.f === 'function');
    }
  });
});
