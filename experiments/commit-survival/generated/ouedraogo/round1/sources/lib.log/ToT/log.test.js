/**
 * Mocha test suite for `node-forge/lib/log.js`
 *
 * The tests cover:
 *  - logger creation and configuration (makeLogger, setLevel, lock)
 *  - message preparation helpers (prepareStandard, prepareFull, prepareStandardFull)
 *  - core dispatch logic (logMessage) including flag handling
 *  - convenience level functions (error, warning, info, debug, verbose)
 *
 * Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const path = require('path');

/**
 * Helper that forces a fresh load of the log module.
 * This clears the internal static state (`sLoggers`, `sConsoleLogger`, etc.)
 * between test groups.
 */
function loadLogModule() {
  const logPath = require.resolve('node-forge/lib/log');
  delete require.cache[logPath];
  return require('node-forge/lib/log');
}

/**
 * Simple in‑memory logger that records every call to its `f` function.
 * It can also be configured with custom flags.
 */
function createRecordingLogger(initialLevel = 'none', flags = 0) {
  const messages = [];
  const logger = {
    flags,
    f: (loggerInstance, message) => {
      // store a shallow copy to avoid later mutation
      messages.push(Object.assign({}, message));
    }
  };
  // `setLevel` will be called later by the test suite
  logger.level = initialLevel;
  return { logger, messages };
}

/* -------------------------------------------------------------------------- */
/*                               Test Suites                                 */
/* -------------------------------------------------------------------------- */

describe('node-forge/lib/log – Core API', function () {
  let log; // the freshly loaded module

  beforeEach(function () {
    log = loadLogModule();
  });

  /* --------------------------- makeLogger --------------------------- */
  describe('#makeLogger', function () {
    it('should return a logger with default level "none" and no flags', function () {
      const dummyFn = () => {};
      const logger = log.makeLogger(dummyFn);
      assert.strictEqual(logger.level, 'none');
      assert.strictEqual(logger.flags, 0);
      assert.strictEqual(logger.f, dummyFn);
    });
  });

  /* --------------------------- setLevel ---------------------------- */
  describe('#setLevel', function () {
    it('should set a valid level and return true', function () {
      const { logger } = createRecordingLogger();
      const result = log.setLevel(logger, 'info');
      assert.strictEqual(result, true);
      assert.strictEqual(logger.level, 'info');
    });

    it('should reject an invalid level and return false (level unchanged)', function () {
      const { logger } = createRecordingLogger();
      logger.level = 'warning'; // initial level
      const result = log.setLevel(logger, 'nonexistent');
      assert.strictEqual(result, false);
      assert.strictEqual(logger.level, 'warning');
    });

    it('should refuse to change level when logger is locked', function () {
      const { logger } = createRecordingLogger();
      log.lock(logger, true); // lock it
      const result = log.setLevel(logger, 'debug');
      assert.strictEqual(result, false);
      // level should stay at the default set by makeLogger ('none')
      assert.strictEqual(logger.level, 'none');
    });
  });

  /* ----------------------------- lock ------------------------------ */
  describe('#lock', function () {
    it('should set the LEVEL_LOCKED flag when called with true or undefined', function () {
      const { logger } = createRecordingLogger();
      assert.strictEqual(logger.flags & log.LEVEL_LOCKED, 0);
      log.lock(logger);
      assert.ok(logger.flags & log.LEVEL_LOCKED);
    });

    it('should clear the LEVEL_LOCKED flag when called with false', function () {
      const { logger } = createRecordingLogger();
      log.lock(logger, true);
      assert.ok(logger.flags & log.LEVEL_LOCKED);
      log.lock(logger, false);
      assert.strictEqual(logger.flags & log.LEVEL_LOCKED, 0);
    });
  });

  /* ---------------------------- addLogger --------------------------- */
  describe('#addLogger', function () {
    it('should make the logger participate in future logMessage dispatches', function () {
      const { logger, messages } = createRecordingLogger('debug');
      log.addLogger(logger);

      // create a fake message that should be delivered
      const testMsg = {
        level: 'info',
        category: 'test',
        message: 'hello',
        arguments: []
      };
      log.logMessage(testMsg);
      assert.strictEqual(messages.length, 1);
      assert.strictEqual(messages[0].message, 'hello');
    });
  });

  /* --------------------------- prepareStandard --------------------------- */
  describe('#prepareStandard', function () {
    it('should add a correctly formatted "standard" string when missing', function () {
      const msg = {
        level: 'warning',
        category: 'myCat',
        message: 'Something went wrong'
      };
      log.prepareStandard(msg);
      const expected = 'WARNING [myCat] Something went wrong';
      assert.strictEqual(msg.standard, expected);
    });

    it('should leave an existing "standard" property untouched', function () {
      const msg = {
        level: 'error',
        category: 'cat',
        message: 'msg',
        standard: 'PRESET'
      };
      log.prepareStandard(msg);
      assert.strictEqual(msg.standard, 'PRESET');
    });
  });

  /* ---------------------------- prepareFull ---------------------------- */
  describe('#prepareFull', function () {
    it('should interpolate message using forge.util.format', function () {
      const msg = {
        level: 'info',
        category: 'cat',
        message: 'Hello %s, you have %d items',
        arguments: ['Bob', 5]
      };
      log.prepareFull(msg);
      // forge.util.format behaves like util.format
      const expected = 'Hello Bob, you have 5 items';
      assert.strictEqual(msg.full, expected);
    });

    it('should not overwrite an existing "full" property', function () {
      const msg = {
        level: 'info',
        category: 'cat',
        message: 'msg',
        arguments: [],
        full: 'ALREADY SET'
      };
      log.prepareFull(msg);
      assert.strictEqual(msg.full, 'ALREADY SET');
    });
  });

  /* ----------------------- prepareStandardFull ---------------------- */
  describe('#prepareStandardFull', function () {
    it('should delegate to prepareStandard and store result in standardFull', function () {
      const msg = {
        level: 'debug',
        category: 'cat',
        message: 'debugging'
      };
      log.prepareStandardFull(msg);
      const expected = 'DEBUG [cat] debugging';
      assert.strictEqual(msg.standardFull, expected);
    });

    it('should not override existing standardFull', function () {
      const msg = {
        level: 'debug',
        category: 'cat',
        message: 'msg',
        standardFull: 'EXISTING'
      };
      log.prepareStandardFull(msg);
      assert.strictEqual(msg.standardFull, 'EXISTING');
    });
  });

  /* --------------------------- logMessage --------------------------- */
  describe('#logMessage', function () {
    it('should dispatch to loggers whose level is >= message level', function () {
      const { logger: loggerInfo, messages: msgsInfo } = createRecordingLogger('info');
      const { logger: loggerError, messages: msgsError } = createRecordingLogger('error');
      log.addLogger(loggerInfo);
      log.addLogger(loggerError);

      // message at level 'warning' (index 2) -> should go to info (index 3) but not error (index 1)
      const warningMsg = {
        level: 'warning',
        category: 'cat',
        message: 'warn',
        arguments: []
      };
      log.logMessage(warningMsg);
      assert.strictEqual(msgsInfo.length, 1);
      assert.strictEqual(msgsError.length, 0);
    });

    it('should bypass level check when logger has NO_LEVEL_CHECK flag', function () {
      const { logger, messages } = createRecordingLogger('none', log.NO_LEVEL_CHECK);
      log.addLogger(logger);

      const verboseMsg = {
        level: 'verbose',
        category: 'cat',
        message: 'very chatty',
        arguments: []
      };
      log.logMessage(verboseMsg);
      assert.strictEqual(messages.length, 1);
      assert.strictEqual(messages[0].level, 'verbose');
    });
  });

  /* --------------------------- Level Functions -------------------------- */
  describe('Convenience level functions (error, warning, info, debug, verbose)', function () {
    const levels = ['error', 'warning', 'info', 'debug', 'verbose'];

    levels.forEach(level => {
      it(`should create a message with level "${level}" and forward to loggers`, function () {
        const { logger, messages } = createRecordingLogger('max'); // accept everything
        log.addLogger(logger);

        // invoke the level function with a category, a format string and two args
        const cat = 'testCat';
        const fmt = 'Value: %s, Count: %d';
        const arg1 = 'X';
        const arg2 = 7;
        log[level](cat, fmt, arg1, arg2);

        assert.strictEqual(messages.length, 1);
        const msg = messages[0];
        assert.strictEqual(msg.level, level);
        assert.strictEqual(msg.category, cat);
        assert.strictEqual(msg.message, fmt);
        assert.deepStrictEqual(msg['arguments'], [arg1, arg2]);
      });
    });
  });
});

/* -------------------------------------------------------------------------- */
/*                         Console Logger Behaviour Tests                     */
/* -------------------------------------------------------------------------- */

describe('node-forge/lib/log – Console logger integration', function () {
  let log;
  let originalConsole;
  let captured = [];

  // Helper to stub console methods we care about
  function stubConsole() {
    originalConsole = global.console;
    captured = [];

    global.console = {
      error: (...args) => captured.push({ method: 'error', args }),
      warn:  (...args) => captured.push({ method: 'warn',  args }),
      info:  (...args) => captured.push({ method: 'info',  args }),
      debug: (...args) => captured.push({ method: 'debug', args }),
      log:   (...args) => captured.push({ method: 'log',   args })
    };
  }

  function restoreConsole() {
    global.console = originalConsole;
  }

  before(function () {
    stubConsole();
    // Reload the module after stubbing console so it builds the console logger
    log = loadLogModule();
  });

  after(function () {
    restoreConsole();
  });

  it('should create a console logger that uses appropriate console methods', function () {
    // The console logger is automatically added by the module during load
    assert.ok(log.consoleLogger, 'consoleLogger should be defined');

    // Emit messages at different levels and verify the correct console method is used
    log.error('cat', 'error %s', 'oops');
    log.warning('cat', 'warn %d', 42);
    log.info('cat', 'info');
    log.debug('cat', 'debug');
    log.verbose('cat', 'verbose');

    // Helper to extract the method name from captured entries
    const methods = captured.map(entry => entry.method);
    // Expected order based on the calls above
    const expected = ['error', 'warn', 'info', 'debug', 'debug']; // verbose maps to debug
    assert.deepStrictEqual(methods, expected);
  });

  it('should prepend the standard formatted prefix before user arguments', function () {
    captured = []; // reset

    log.info('myCat', 'Hello %s', 'World');
    // The first argument passed to console.info should be the standard prefix
    const entry = captured.find(e => e.method === 'info');
    assert.ok(entry, 'info entry should be captured');

    const firstArg = entry.args[0];
    // Expected format: "INFO [myCat] Hello %s"
    assert.strictEqual(firstArg, 'INFO [myCat] Hello %s');

    // Remaining args should be the original extra arguments
    assert.deepStrictEqual(entry.args.slice(1), ['World']);
  });
});
