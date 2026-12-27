/**
 * Mocha test suite for the `node-forge/lib/log` module.
 *
 * The tests cover:
 *  - Exported API extraction
 *  - Basic functionality of each exported function
 *  - Edge‑case handling and error scenarios
 *
 * Run with:
 *   mocha log.test.js
 *
 * Note: The test file uses only Node built‑in modules and the
 * `node-forge` package itself.
 */

const assert = require('assert');
const log = require('node-forge/lib/log');

// -----------------------------------------------------------------------------
// Helper utilities for the tests
// -----------------------------------------------------------------------------
/**
 * Creates a simple logger that records every call to its logging function.
 *
 * @param {Object} [options] - optional flags to set on the logger.
 * @returns {{records: Array, logger: Object}} An object containing the
 *          logger and an array where each call is stored.
 */
function createRecordingLogger(options = {}) {
  const records = [];
  const logger = log.makeLogger(function (loggerObj, message) {
    records.push({ logger: loggerObj, message });
  });
  // Apply any flag modifications requested by the caller.
  if (options.flags !== undefined) {
    logger.flags = options.flags;
  }
  // Default level is 'none' (set by makeLogger). Allow caller to set a level.
  if (options.level) {
    log.setLevel(logger, options.level);
  }
  return { records, logger };
}

/**
 * Clears all registered loggers by directly mutating the internal array.
 * This is safe for tests because the array is only used within this module.
 */
function clearAllLoggers() {
  // The internal array is not exported, but we can reach it via the
  // closure of the module (Node caches the module instance).
  // The only way to reset it is to delete the cached module and reload it.
  delete require.cache[require.resolve('node-forge/lib/log')];
}

/**
 * Returns a fresh instance of the log module (with a clean internal state).
 */
function freshLogModule() {
  clearAllLoggers();
  return require('node-forge/lib/log');
}

// -----------------------------------------------------------------------------
// 1. Exported functions & signatures (documented for reference)
// -----------------------------------------------------------------------------
/*
  log.logMessage(message)
  log.prepareStandard(message)
  log.prepareFull(message)
  log.prepareStandardFull(message)
  log.makeLogger(logFunction) -> logger
  log.setLevel(logger, level) -> boolean
  log.lock(logger, lock?) -> void
  log.addLogger(logger) -> void
  // level shortcuts (all accept: (category, message, ...args))
  log.error(category, message, ...args)
  log.warning(category, message, ...args)
  log.info(category, message, ...args)
  log.debug(category, message, ...args)
  log.verbose(category, message, ...args)
*/

describe('node-forge/lib/log – public API', function () {
  // Use a fresh module for each top‑level describe block to avoid cross‑test
  // contamination.
  let logModule;
  beforeEach(function () {
    logModule = freshLogModule();
  });

  // -------------------------------------------------------------------------
  // 2. Basic functionality tests
  // -------------------------------------------------------------------------
  describe('makeLogger & addLogger', function () {
    it('should create a logger with default level "none"', function () {
      const { logger } = createRecordingLogger();
      assert.strictEqual(logger.level, 'none');
    });

    it('addLogger should make the logger receive messages', function () {
      const { records, logger } = createRecordingLogger();
      logModule.addLogger(logger);
      // invoke a level function (info) which will dispatch a message
      logModule.info('testCat', 'testMsg');
      assert.strictEqual(records.length, 1);
      const rec = records[0];
      assert.strictEqual(rec.message.category, 'testCat');
      assert.strictEqual(rec.message.message, 'testMsg');
      assert.strictEqual(rec.message.level, 'info');
    });
  });

  describe('setLevel', function () {
    it('should set a valid level and return true', function () {
      const { logger } = createRecordingLogger();
      const result = logModule.setLevel(logger, 'debug');
      assert.strictEqual(result, true);
      assert.strictEqual(logger.level, 'debug');
    });

    it('should reject an invalid level and return false', function () {
      const { logger } = createRecordingLogger();
      const result = logModule.setLevel(logger, 'nonexistent');
      assert.strictEqual(result, false);
      // level should stay unchanged ('none')
      assert.strictEqual(logger.level, 'none');
    });

    it('should not change level when logger is locked', function () {
      const { logger } = createRecordingLogger();
      logModule.lock(logger); // lock with default true
      const changed = logModule.setLevel(logger, 'debug');
      assert.strictEqual(changed, false);
      assert.strictEqual(logger.level, 'none');
    });
  });

  describe('lock', function () {
    it('should lock and unlock a logger correctly', function () {
      const { logger } = createRecordingLogger();
      logModule.lock(logger, true);
      assert.ok(logger.flags & logModule.LEVEL_LOCKED);
      // unlock
      logModule.lock(logger, false);
      assert.ok(!(logger.flags & logModule.LEVEL_LOCKED));
    });
  });

  describe('logMessage filtering', function () {
    it('should dispatch messages only to loggers whose level permits it', function () {
      const { records: recA, logger: loggerA } = createRecordingLogger({ level: 'error' });
      const { records: recB, logger: loggerB } = createRecordingLogger({ level: 'debug' });
      logModule.addLogger(loggerA);
      logModule.addLogger(loggerB);

      // 'info' is less severe than 'error' (index higher), so only loggerB should receive it.
      logModule.info('cat', 'info message');
      assert.strictEqual(recA.length, 0);
      assert.strictEqual(recB.length, 1);
    });

    it('should ignore level check when logger has NO_LEVEL_CHECK flag', function () {
      const { records, logger } = createRecordingLogger({ level: 'error', flags: logModule.NO_LEVEL_CHECK });
      logModule.addLogger(logger);
      // Even though logger level is 'error', an 'info' message should still be delivered.
      logModule.info('cat', 'info message');
      assert.strictEqual(records.length, 1);
    });
  });

  describe('prepareStandard', function () {
    it('should add a "standard" property when missing', function () {
      const msg = { level: 'info', category: 'cat', message: 'msg' };
      logModule.prepareStandard(msg);
      const expectedPrefix = logModule.levels[logModule.levels.indexOf('info')].toUpperCase(); // "INFO"
      assert.ok(msg.standard.includes('INFO [cat] msg'));
    });

    it('should leave existing "standard" untouched', function () {
      const msg = { level: 'info', category: 'cat', message: 'msg', standard: 'already set' };
      logModule.prepareStandard(msg);
      assert.strictEqual(msg.standard, 'already set');
    });
  });

  describe('prepareFull', function () {
    it('should interpolate % placeholders using arguments', function () {
      const msg = {
        level: 'info',
        category: 'cat',
        message: 'Hello %s %d',
        arguments: ['World', 42]
      };
      logModule.prepareFull(msg);
      // forge.util.format does the interpolation
      const expected = require('node-forge/lib/util').format('Hello %s %d', 'World', 42);
      assert.strictEqual(msg.full, expected);
    });

    it('should not overwrite an existing "full" property', function () {
      const msg = {
        level: 'info',
        category: 'cat',
        message: 'msg',
        arguments: [],
        full: 'pre‑existing'
      };
      logModule.prepareFull(msg);
      assert.strictEqual(msg.full, 'pre‑existing');
    });
  });

  describe('prepareStandardFull', function () {
    it('should set "standardFull" equal to the standard representation', function () {
      const msg = { level: 'warning', category: 'cat', message: 'msg' };
      logModule.prepareStandardFull(msg);
      assert.ok(msg.standardFull);
      assert.ok(msg.standard);
      assert.strictEqual(msg.standardFull, msg.standard);
    });

    it('should leave existing "standardFull" untouched', function () {
      const msg = {
        level: 'warning',
        category: 'cat',
        message: 'msg',
        standardFull: 'already there',
        standard: 'standard text'
      };
      logModule.prepareStandardFull(msg);
      assert.strictEqual(msg.standardFull, 'already there');
    });
  });

  // -------------------------------------------------------------------------
  // 3. Edge‑case & exception handling tests
  // -------------------------------------------------------------------------
  describe('Edge cases & error handling', function () {
    it('logMessage should gracefully handle a message with unknown level', function () {
      // Create a logger that records calls.
      const { records, logger } = createRecordingLogger({ level: 'debug' });
      logModule.addLogger(logger);

      // Manually craft a malformed message (level not in sLevelInfo)
      const badMsg = { level: 'nonexistent', category: 'cat', message: 'msg' };
      // The function should not throw.
      assert.doesNotThrow(() => logModule.logMessage(badMsg));
      // Since the level is unknown, the internal lookup will be undefined,
      // resulting in NaN index; the comparison will be false, so logger not called.
      assert.strictEqual(records.length, 0);
    });

    it('makeLogger should throw if logFunction is not a function', function () {
      assert.throws(() => logModule.makeLogger(undefined), TypeError);
    });

    it('setLevel should ignore attempts to set level on a null logger', function () {
      const result = logModule.setLevel(null, 'info');
      assert.strictEqual(result, false);
    });

    it('level shortcut functions should handle zero additional arguments', function () {
      const { records, logger } = createRecordingLogger({ level: 'debug' });
      logModule.addLogger(logger);
      // Call with only category and message
      logModule.error('catOnly', 'simple error');
      assert.strictEqual(records.length, 1);
      const msg = records[0].message;
      assert.deepStrictEqual(msg['arguments'], []); // no extra args
    });

    it('level shortcut should correctly forward multiple arguments', function () {
      const { records, logger } = createRecordingLogger({ level: 'debug' });
      logModule.addLogger(logger);
      logModule.debug('myCat', 'msg %s %d', 'test', 7);
      const msg = records[0].message;
      assert.deepStrictEqual(msg['arguments'], ['test', 7]);
    });
  });

  // -------------------------------------------------------------------------
  // 4. Integration test with the built‑in console logger (if present)
  // -------------------------------------------------------------------------
  describe('Console logger integration (Node environment)', function () {
    it('should expose a consoleLogger object', function () {
      // In Node, console exists, so the module creates a console logger.
      assert.ok(logModule.consoleLogger);
      // Verify that its level is at least "debug" as set in the source.
      const levelIdx = logModule.levels.indexOf(logModule.consoleLogger.level);
      const debugIdx = logModule.levels.indexOf('debug');
      assert.ok(levelIdx >= debugIdx);
    });

    it('consoleLogger should respect level filtering', function () {
      // Capture console output by temporarily overriding console.log
      const originalLog = console.log;
      let captured = null;
      console.log = function (...args) {
        captured = args;
      };

      try {
        // Force console logger to a low level to ensure the message passes.
        logModule.setLevel(logModule.consoleLogger, 'info');
        // Use a level that is allowed (info)
        logModule.info('consoleTest', 'Hello %s', 'World');
        // The console logger uses prepareStandardFull for non‑Firebug consoles,
        // which ultimately calls console.log with a single string argument.
        assert.ok(Array.isArray(captured));
        assert.ok(captured[0].includes('INFO [consoleTest] Hello World'));
      } finally {
        // Restore original console.log
        console.log = originalLog;
      }
    });
  });
});
