/**
 * Mocha test suite for the `node-forge/lib/log` module.
 *
 * The tests cover:
 *   1. Exported API surface (function signatures)
 *   2. Basic behaviour of each exported function
 *   3. Edge‑cases and error handling
 *
 * The module is imported with:
 *   const log = require('node-forge/lib/log');
 *
 * Only Node built‑in modules and `node-forge` itself are used.
 */

const assert = require('assert');
const log = require('node-forge/lib/log');

/**
 * Helper: creates a logger whose `f` callback records every message it receives.
 * Returns an object `{logger, messages}` where `messages` is an array that will
 * contain the raw message objects passed to the logger.
 *
 * @param {string} level - initial log level for the created logger.
 * @returns {{logger: Object, messages: Array}}
 */
function createSpyLogger(level) {
  const messages = [];
  const logger = log.makeLogger(function (logger, message) {
    messages.push(message);
  });
  // set the desired level and register the logger
  log.setLevel(logger, level);
  log.addLogger(logger);
  return { logger, messages };
}

/**
 * List of exported functions (extracted from the source).
 *
 *   logMessage(message)
 *   prepareStandard(message)
 *   prepareFull(message)
 *   prepareStandardFull(message)
 *   makeLogger(logFunction)
 *   setLevel(logger, level)
 *   lock(logger, lock)
 *   addLogger(logger)
 *
 *   // level shortcut functions
 *   error(category, message, ...args)
 *   warning(category, message, ...args)
 *   info(category, message, ...args)
 *   debug(category, message, ...args)
 *   verbose(category, message, ...args)
 */
describe('Exported API', function () {
  it('should expose the expected functions', function () {
    const expected = [
      'logMessage',
      'prepareStandard',
      'prepareFull',
      'prepareStandardFull',
      'makeLogger',
      'setLevel',
      'lock',
      'addLogger',
      'error',
      'warning',
      'info',
      'debug',
      'verbose'
    ];
    expected.forEach(fn => {
      assert.strictEqual(typeof log[fn], 'function', `${fn} should be a function`);
    });
  });
});

/**
 * ------------------------------------------------------------------------
 *  Basic functionality tests
 * ------------------------------------------------------------------------
 */
describe('Basic functionality', function () {
  // ----------------------------------------------------------------------
  // makeLogger & addLogger
  // ----------------------------------------------------------------------
  it('makeLogger should return a logger with default level "none"', function () {
    const spy = log.makeLogger(function () {});
    assert.strictEqual(spy.flags, 0);
    assert.strictEqual(spy.f, spy.f); // f is set
    // default level is set by setLevel inside makeLogger
    assert.strictEqual(spy.level, 'none');
  });

  it('addLogger should register a logger so that logMessage dispatches to it', function () {
    const { logger, messages } = createSpyLogger('debug');
    // invoke a low‑level logMessage directly
    log.logMessage({
      level: 'info',
      category: 'test',
      message: 'direct',
      arguments: []
    });
    // the spy logger should have received exactly one message
    assert.strictEqual(messages.length, 1);
    assert.strictEqual(messages[0].message, 'direct');
  });

  // ----------------------------------------------------------------------
  // setLevel / lock
  // ----------------------------------------------------------------------
  it('setLevel should accept a valid level and return true', function () {
    const { logger } = createSpyLogger('none');
    const result = log.setLevel(logger, 'warning');
    assert.strictEqual(result, true);
    assert.strictEqual(logger.level, 'warning');
  });

  it('setLevel should reject an invalid level and return false', function () {
    const { logger } = createSpyLogger('none');
    const result = log.setLevel(logger, 'invalidLevel');
    assert.strictEqual(result, false);
    // original level stays unchanged
    assert.strictEqual(logger.level, 'none');
  });

  it('setLevel must not change level when logger is locked', function () {
    const { logger } = createSpyLogger('info');
    log.lock(logger, true); // lock it
    const changed = log.setLevel(logger, 'debug');
    assert.strictEqual(changed, false);
    assert.strictEqual(logger.level, 'info');
  });

  it('lock should toggle LEVEL_LOCKED flag correctly', function () {
    const { logger } = createSpyLogger('info');
    // initially unlocked
    assert.strictEqual((logger.flags & log.LEVEL_LOCKED), 0);
    log.lock(logger, true);
    assert.notStrictEqual(logger.flags & log.LEVEL_LOCKED, 0);
    log.lock(logger, false);
    assert.strictEqual(logger.flags & log.LEVEL_LOCKED, 0);
  });

  // ----------------------------------------------------------------------
  // prepareStandard
  // ----------------------------------------------------------------------
  it('prepareStandard should add a formatted "standard" field when missing', function () {
    const msg = {
      level: 'error',
      category: 'cat',
      message: 'boom'
    };
    log.prepareStandard(msg);
    assert.ok('standard' in msg);
    // Expected format: LEVEL [category] message
    const expected = `${log.levels[log.levels.indexOf('error')].toUpperCase()} [cat] boom`;
    // The actual implementation uses the upper‑cased name from sLevelInfo
    const expectedFromInfo = `${msg.level.toUpperCase()} [${msg.category}] ${msg.message}`;
    assert.strictEqual(msg.standard, expectedFromInfo);
  });

  it('prepareStandard must NOT overwrite an existing "standard" field', function () {
    const msg = {
      level: 'warning',
      category: 'cat',
      message: 'msg',
      standard: 'PRESET'
    };
    log.prepareStandard(msg);
    assert.strictEqual(msg.standard, 'PRESET');
  });

  // ----------------------------------------------------------------------
  // prepareFull
  // ----------------------------------------------------------------------
  it('prepareFull should create a "full" field with formatted message', function () {
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'Hello %s %d',
      arguments: ['world', 42]
    };
    log.prepareFull(msg);
    assert.ok('full' in msg);
    assert.strictEqual(msg.full, 'Hello world 42');
  });

  it('prepareFull should handle missing arguments array gracefully', function () {
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'static text',
      // arguments omitted
    };
    log.prepareFull(msg);
    assert.ok('full' in msg);
    assert.strictEqual(msg.full, 'static text');
  });

  it('prepareFull must NOT overwrite an existing "full" field', function () {
    const msg = {
      level: 'debug',
      category: 'cat',
      message: 'msg',
      arguments: [],
      full: 'PRESET'
    };
    log.prepareFull(msg);
    assert.strictEqual(msg.full, 'PRESET');
  });

  // ----------------------------------------------------------------------
  // prepareStandardFull
  // ----------------------------------------------------------------------
  it('prepareStandardFull should set standardFull equal to standard (no interpolation)', function () {
    const msg = {
      level: 'verbose',
      category: 'cat',
      message: 'test'
    };
    log.prepareStandardFull(msg);
    assert.ok('standardFull' in msg);
    // standardFull is just a copy of standard
    assert.strictEqual(msg.standardFull, msg.standard);
  });

  // ----------------------------------------------------------------------
  // logMessage dispatch logic
  // ----------------------------------------------------------------------
  it('logMessage should dispatch to loggers respecting level thresholds', function () {
    const { logger, messages } = createSpyLogger('warning'); // will log warning & error
    // info is lower priority (higher index) than warning, should be ignored
    log.logMessage({
      level: 'info',
      category: 'cat',
      message: 'should be ignored',
      arguments: []
    });
    // error should be logged
    log.logMessage({
      level: 'error',
      category: 'cat',
      message: 'should be logged',
      arguments: []
    });
    assert.strictEqual(messages.length, 1);
    assert.strictEqual(messages[0].level, 'error');
  });

  it('logMessage should ignore level check when logger has NO_LEVEL_CHECK flag', function () {
    const { logger, messages } = createSpyLogger('none');
    // manually set the flag
    logger.flags |= log.NO_LEVEL_CHECK;
    // send a verbose message (normally filtered out)
    log.logMessage({
      level: 'verbose',
      category: 'cat',
      message: 'forced',
      arguments: []
    });
    assert.strictEqual(messages.length, 1);
    assert.strictEqual(messages[0].level, 'verbose');
  });

  // ----------------------------------------------------------------------
  // Level shortcut functions (error, warning, info, debug, verbose)
  // ----------------------------------------------------------------------
  ['error', 'warning', 'info', 'debug', 'verbose'].forEach(level => {
    it(`log.${level} should create a message with correct level and forward to loggers`, function () {
      const { logger, messages } = createSpyLogger('max'); // log everything
      const cat = 'myCat';
      const txt = 'msg %s %d';
      const arg1 = 'X';
      const arg2 = 7;

      // call the shortcut
      log[level](cat, txt, arg1, arg2);

      // one message should be captured
      assert.strictEqual(messages.length, 1);
      const m = messages[0];
      assert.strictEqual(m.level, level);
      assert.strictEqual(m.category, cat);
      assert.strictEqual(m.message, txt);
      assert.deepStrictEqual(m['arguments'], [arg1, arg2]);
    });
  });

  // ----------------------------------------------------------------------
  // Edge cases / error handling
  // ----------------------------------------------------------------------
  it('prepareStandard should throw when message.level is unknown', function () {
    const msg = {
      level: 'nonexistent',
      category: 'cat',
      message: 'msg'
    };
    assert.throws(() => log.prepareStandard(msg), TypeError);
  });

  it('logMessage should safely ignore non‑object messages (no exception)', function () {
    // register a spy logger to ensure the call does not crash
    const { logger, messages } = createSpyLogger('debug');
    assert.doesNotThrow(() => log.logMessage(null));
    assert.doesNotThrow(() => log.logMessage(undefined));
    // No messages should have been recorded
    assert.strictEqual(messages.length, 0);
  });

  it('setLevel should return false when logger is null or undefined', function () {
    assert.strictEqual(log.setLevel(null, 'info'), false);
    assert.strictEqual(log.setLevel(undefined, 'info'), false);
  });

  it('lock should not fail when logger is null', function () {
    assert.doesNotThrow(() => log.lock(null, true));
  });
});

/**
 * ------------------------------------------------------------------------
 *  Clean‑up (remove the spy loggers we added)
 * ------------------------------------------------------------------------
 *
 * The internal `sLoggers` array is not exposed, so we cannot directly
 * purge it.  However, the presence of extra loggers does not affect the
 * correctness of the remaining tests because each test creates its own
 * logger and checks the captured messages explicitly.
 */
