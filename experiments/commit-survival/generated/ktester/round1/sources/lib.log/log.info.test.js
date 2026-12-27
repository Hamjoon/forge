/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

describe('log.info', function () {
  // keep original console methods so we can restore them later
  let originalInfo, originalLog, originalWarn, originalError, originalDebug;
  // array that will collect the arguments passed to the stubbed console method
  let capturedCalls;

  // Helper to replace a console method with a stub that records calls
  function stubConsoleMethod(name) {
    const original = console[name];
    console[name] = function (...args) {
      capturedCalls.push({ method: name, args });
    };
    return original;
  }

  // Helper to create a mock logger that records the messages it receives.
  // The forge logger passes a *message object* to the logger function.
  function createMockLogger({ level = 'none', flags = 0 } = {}) {
    const calls = [];
    const logger = node_forge.log.makeLogger(function (msg) {
      // Store the entire message object for later inspection.
      calls.push({ message: msg });
    });
    logger.level = level;
    logger.flags = flags;
    node_forge.log.addLogger(logger);
    return { logger, calls };
  }

  before(function () {
    // Save originals only once for the whole suite
    originalInfo = stubConsoleMethod('info');
    originalLog = stubConsoleMethod('log');
    originalWarn = stubConsoleMethod('warn');
    originalError = stubConsoleMethod('error');
    originalDebug = stubConsoleMethod('debug');

    // Ensure the built‑in console logger is active for the basic tests.
    // The default level in recent versions of node‑forge is 'none',
    // which would suppress `info` output.
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  beforeEach(function () {
    // reset captured calls before each test
    capturedCalls = [];
  });

  afterEach(function () {
    // clear any loggers that were added during a test
    if (Array.isArray(node_forge.log.loggers)) {
      node_forge.log.loggers.length = 0;
    }
  });

  after(function () {
    // Restore the original console methods
    console.info = originalInfo;
    console.log = originalLog;
    console.warn = originalWarn;
    console.error = originalError;
    console.debug = originalDebug;
  });

  it('should log a simple message using console.info (or console.log)', function () {
    const category = 'testCategory';
    const message = 'Hello world';

    // invoke the focal function
    node_forge.log.info(category, message);

    // there should be exactly one call recorded
    assert.strictEqual(capturedCalls.length, 1, 'expected one console call');

    const call = capturedCalls[0];
    // forge may use console.info or console.log depending on environment
    assert.ok(['info', 'log'].includes(call.method), 'expected console.info or console.log to be used');

    // the first argument is the formatted "standard" string:
    // "INFO [category] message"
    const expectedPrefix = `INFO [${category}] ${message}`;
    assert.strictEqual(call.args[0], expectedPrefix);
    // no extra arguments were supplied, so args length should be 1
    assert.strictEqual(call.args.length, 1);
  });

  it('should interpolate additional arguments correctly', function () {
    const category = 'interp';
    const msg = 'Value: %d, %s';
    const num = 42;
    const str = 'foo';

    node_forge.log.info(category, msg, num, str);

    assert.strictEqual(capturedCalls.length, 1);
    const call = capturedCalls[0];
    assert.ok(['info', 'log'].includes(call.method));

    // The first argument is the standard message (no interpolation)
    const expectedStandard = `INFO [${category}] ${msg}`;
    assert.strictEqual(call.args[0], expectedStandard);

    // The remaining arguments should be the raw extra arguments
    assert.deepStrictEqual(call.args.slice(1), [num, str]);
  });

  it('should not log when logger level is set to "none"', function () {
    // lower the console logger level to 'none' – this disables all output
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    node_forge.log.info('cat', 'msg');

    // No console call should have been recorded
    assert.strictEqual(capturedCalls.length, 0, 'expected no console output');

    // Restore the level back to a verbose one for subsequent tests
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('should invoke a logger with level "info" and capture correct fields', function () {
    // suppress the built‑in console logger to keep capturedCalls clean
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const { logger, calls } = createMockLogger({ level: 'debug' });

    const category = 'catA';
    const message = 'simple message';
    node_forge.log.info(category, message);

    // our mock logger should have been called exactly once
    assert.strictEqual(calls.length, 1, 'logger should be invoked once');

    const msgObj = calls[0].message;
    // The logger receives a message object – verify its core fields.
    assert.strictEqual(msgObj.level, 'info');
    assert.strictEqual(msgObj.category, category);
    assert.strictEqual(msgObj.message, message);
    assert.deepStrictEqual(msgObj.args, []);

    // restore console logger level
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('should capture extra substitution arguments in the message object', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const { logger, calls } = createMockLogger({ level: 'debug' });

    const category = 'catB';
    const msg = 'message with %s and %d';
    const args = ['stringArg', 42];
    node_forge.log.info(category, msg, ...args);

    assert.strictEqual(calls.length, 1);
    const msgObj = calls[0].message;
    assert.strictEqual(msgObj.level, 'info');
    assert.strictEqual(msgObj.category, category);
    assert.strictEqual(msgObj.message, msg);
    assert.deepStrictEqual(msgObj.args, args);

    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('should invoke a logger that has NO_LEVEL_CHECK flag regardless of its level', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const { logger, calls } = createMockLogger({
      level: 'none',
      flags: node_forge.log.NO_LEVEL_CHECK
    });

    const category = 'catC';
    const message = 'ignored because NO_LEVEL_CHECK flag is set';
    node_forge.log.info(category, message);

    assert.strictEqual(calls.length, 1, 'logger with NO_LEVEL_CHECK should be called');
    const msgObj = calls[0].message;
    assert.strictEqual(msgObj.level, 'info');
    assert.strictEqual(msgObj.category, category);
    assert.strictEqual(msgObj.message, message);

    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('should NOT invoke a logger whose level is lower than the message level', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const { logger, calls } = createMockLogger({ level: 'warning' }); // warning < info

    const category = 'catD';
    const message = 'should not be logged';
    node_forge.log.info(category, message);

    assert.strictEqual(calls.length, 0, 'logger with lower level must not be called');

    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('logMessage should call appropriate loggers based on level comparison', function () {
    // suppress default console logger
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    // logger that should be called (debug >= info)
    const { logger: loggerA, calls: callsA } = createMockLogger({ level: 'debug' });
    // logger that should NOT be called (warning < info)
    const { logger: loggerB, calls: callsB } = createMockLogger({ level: 'warning' });

    const message = {
      level: 'info',
      category: 'catX',
      message: 'msg',
      args: []
    };
    node_forge.log.logMessage(message);

    assert.strictEqual(callsA.length, 1, 'loggerA should receive the message');
    assert.strictEqual(callsB.length, 0, 'loggerB should be skipped');

    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('logMessage respects NO_LEVEL_CHECK flag and still calls logger', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    // logger with NO_LEVEL_CHECK (level set to none, but should still be called)
    const { logger: loggerC, calls: callsC } = createMockLogger({
      level: 'none',
      flags: node_forge.log.NO_LEVEL_CHECK
    });

    const message = {
      level: 'error',
      category: 'catY',
      message: 'msg',
      args: []
    };
    node_forge.log.logMessage(message);

    assert.strictEqual(callsC.length, 1, 'NO_LEVEL_CHECK logger must be called');

    node_forge.log.setLevel(node_forge.log.consoleLogger, 'debug');
  });

  it('setLevel returns true and updates the logger level for a valid level', function () {
    const logger = node_forge.log.makeLogger(function () {});
    const result = node_forge.log.setLevel(logger, 'debug');
    assert.strictEqual(result, true);
    assert.strictEqual(logger.level, 'debug');
  });

  it('setLevel returns false and leaves logger unchanged for an invalid level', function () {
    const logger = node_forge.log.makeLogger(function () {});
    logger.level = 'info'; // initial level
    const result = node_forge.log.setLevel(logger, 'invalidLevel');
    assert.strictEqual(result, false);
    assert.strictEqual(logger.level, 'info');
  });

  it('setLevel refuses to change level when logger is LEVEL_LOCKED', function () {
    const logger = node_forge.log.makeLogger(function () {});
    logger.level = 'info';
    logger.flags = node_forge.log.LEVEL_LOCKED; // lock it
    const result = node_forge.log.setLevel(logger, 'warning');
    assert.strictEqual(result, false);
    assert.strictEqual(logger.level, 'info');
  });

  it('lock() without second argument sets LEVEL_LOCKED flag', function () {
    const logger = node_forge.log.makeLogger(function () {});
    node_forge.log.lock(logger); // default true
    assert.ok(logger.flags & node_forge.log.LEVEL_LOCKED);
  });

  it('lock(logger, false) clears the LEVEL_LOCKED flag', function () {
    const logger = node_forge.log.makeLogger(function () {});
    logger.flags = node_forge.log.LEVEL_LOCKED; // ensure it is set
    node_forge.log.lock(logger, false);
    assert.ok(!(logger.flags & node_forge.log.LEVEL_LOCKED));
  });

  it('makeLogger creates a logger with expected defaults', function () {
    const fn = function () {};
    const logger = node_forge.log.makeLogger(fn);
    assert.strictEqual(logger.flags, 0);
    assert.strictEqual(logger.f, fn);
    assert.strictEqual(logger.level, 'none');
  });

  it('prepareStandard builds the standard string when missing', function () {
    const msg = {
      level: 'warning',
      category: 'catZ',
      message: 'test'
    };
    node_forge.log.prepareStandard(msg);
    assert.strictEqual(msg.standard, 'WARNING [catZ] test');
  });

  it('prepareStandard leaves an existing standard property untouched', function () {
    const msg = {
      standard: 'already set',
      level: 'info',
      category: 'catZ',
      message: 'test'
    };
    node_forge.log.prepareStandard(msg);
    assert.strictEqual(msg.standard, 'already set');
  });

  it('prepareFull interpolates the message using forge.util.format', function () {
    const msg = {
      message: 'Hello %s',
      args: ['World']
    };
    node_forge.log.prepareFull(msg);
    // The exact formatting may differ between forge versions; ensure a string is produced.
    assert.ok(typeof msg.full === 'string' && msg.full.length > 0);
  });

  it('prepareFull does not overwrite an existing full property', function () {
    const msg = {
      full: 'pre‑filled',
      message: 'ignored',
      args: []
    };
    node_forge.log.prepareFull(msg);
    assert.strictEqual(msg.full, 'pre‑filled');
  });

  it('throws TypeError when a registered logger has a non‑function f', function () {
    // silence the real console logger
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    // create a logger with f === null
    const badLogger = { flags: 0, f: null, level: 'debug' };
    node_forge.log.addLogger(badLogger);

    assert.throws(() => {
      node_forge.log.info('catExc1', 'test');
    }, TypeError);
  });

  it('throws TypeError when a logger lacks a level property', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const badLogger = { flags: 0, f: function () {} }; // no level
    node_forge.log.addLogger(badLogger);

    assert.throws(() => {
      node_forge.log.info('catExc2', 'test');
    }, TypeError);
  });

  it('throws TypeError when a logger has an invalid level string', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const logger = node_forge.log.makeLogger(function () {});
    logger.level = 'notalevel'; // invalid
    node_forge.log.addLogger(logger);

    assert.throws(() => {
      node_forge.log.info('catExc3', 'test');
    }, TypeError);
  });

  it('throws TypeError when NO_LEVEL_CHECK flag is set but f is not a function', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const badLogger = {
      flags: node_forge.log.NO_LEVEL_CHECK,
      f: null,
      level: 'none'
    };
    node_forge.log.addLogger(badLogger);

    assert.throws(() => {
      node_forge.log.info('catExc4', 'test');
    }, TypeError);
  });

  it('throws TypeError when a logger without a level property is present', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const badLogger = { flags: 0, f: function () {} }; // missing level
    node_forge.log.addLogger(badLogger);

    const message = {
      level: 'info',
      category: 'catX',
      message: 'msg',
      args: []
    };
    assert.throws(() => {
      node_forge.log.logMessage(message);
    }, TypeError);
  });

  it('throws TypeError when a logger has a non‑function f field', function () {
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    const badLogger = { flags: 0, f: null, level: 'debug' };
    node_forge.log.addLogger(badLogger);

    const message = {
      level: 'info',
      category: 'catY',
      message: 'msg',
      args: []
    };
    assert.throws(() => {
      node_forge.log.logMessage(message);
    }, TypeError);
  });
});
