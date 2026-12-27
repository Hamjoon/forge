const assert = require('assert');
const node_forge = require('node-forge');

const fs = require('fs');
const path = require('path');
const Module = require('module');

/**
 * Load a fresh copy of the `node-forge/lib/log` module in an isolated sandbox.
 * This uses Node's internal `Module` constructor so that the module's own
 * `require` resolves relative to its file location (avoiding the "./forge"
 * resolution error that occurs with a plain `vm.runInNewContext`).
 */
function loadFreshLog() {
  const logPath = require.resolve('node-forge/lib/log');

  // Create a new module instance with the correct filename and paths.
  const freshModule = new Module(logPath, module);
  freshModule.filename = logPath;
  freshModule.paths = Module._nodeModulePaths(path.dirname(logPath));

  // Load the file – this populates `freshModule.exports`.
  freshModule.load(logPath);
  return freshModule.exports; // the `forge.log` object
}

/**
 * Helper that silences the built‑in console logger so it does not interfere
 * with our custom capture array.
 */
function silenceConsoleLogger(log) {
  if (log.consoleLogger) {
    // set the logger's level to the lowest possible so it never matches
    log.setLevel(log.consoleLogger, 'none');
  }
}

/* -------------------------------------------------------------------------- */
/*  Global fixtures for the `node_forge.log` instance used by the first set   */
/*  of tests.                                                                */
/* -------------------------------------------------------------------------- */

let captured;          // stores messages received by the custom logger
let testLogger;        // the logger we register for each test

before(function () {
  // No global setup required for the library
});

beforeEach(function () {
  // reset capture array
  captured = [];

  // create a logger whose function records the *last* argument (the message)
  // This works for both the normal two‑argument call (logger, message) and
  // the NO_LEVEL_CHECK one‑argument call (message only).
  testLogger = node_forge.log.makeLogger(function () {
    const message = arguments[arguments.length - 1];
    captured.push(message);
  });

  // make sure the logger is enabled for all levels by default
  node_forge.log.setLevel(testLogger, 'debug');

  // silence the built‑in console logger to avoid duplicate captures
  silenceConsoleLogger(node_forge.log);

  // register the logger with the library
  node_forge.log.addLogger(testLogger);
});

afterEach(function () {
  // The library does not expose a way to remove a logger.
  // Because each test creates its own logger and only inspects the
  // messages it receives, we can safely leave the logger in the internal
  // list – it will not interfere with subsequent tests.
  captured = null;
  testLogger = null;
});

after(function () {
  // No global teardown required
});

/* -------------------------------------------------------------------------- */
/*  Tests that use the shared `node_forge.log` instance                         */
/* -------------------------------------------------------------------------- */

describe('log.logMessage', function () {
  it('should not dispatch a message when logger level is lower than message level', function () {
    const msg = {
      level: 'verbose',
      category: 'test',
      message: 'this should be filtered',
      arguments: []
    };

    node_forge.log.logMessage(msg);
    assert.strictEqual(captured.length, 0);
  });

  it('should dispatch a message when logger level permits it', function () {
    const msg = {
      level: 'info',
      category: 'test',
      message: 'info message',
      arguments: ['arg1', 42]
    };

    node_forge.log.logMessage(msg);
    assert.strictEqual(captured.length, 1);
    const received = captured[0];
    assert.strictEqual(received.level, 'info');
    assert.strictEqual(received.category, 'test');
    assert.strictEqual(received.message, 'info message');
    assert.deepStrictEqual(received.arguments, ['arg1', 42]);
  });

  it('should dispatch a message regardless of level when NO_LEVEL_CHECK flag is set', function () {
    testLogger.flags |= node_forge.log.NO_LEVEL_CHECK;

    const msg = {
      level: 'verbose',
      category: 'test',
      message: 'forced through',
      arguments: []
    };

    node_forge.log.logMessage(msg);
    assert.strictEqual(captured.length, 1);
    assert.strictEqual(captured[0].level, 'verbose');
  });

  it('should honour NO_LEVEL_CHECK flag and call logger with only the message', function () {
    // logger A – NO_LEVEL_CHECK
    const loggerA = node_forge.log.makeLogger(function (logger, message) {
      captured.push({type: 'A', args: arguments.length});
    });
    loggerA.flags |= node_forge.log.NO_LEVEL_CHECK;
    node_forge.log.setLevel(loggerA, 'error');
    node_forge.log.addLogger(loggerA);

    // logger B – normal, level warning
    const loggerB = node_forge.log.makeLogger(function (logger, message) {
      captured.push({type: 'B', args: arguments.length});
    });
    node_forge.log.setLevel(loggerB, 'warning');
    node_forge.log.addLogger(loggerB);

    // logger C – normal, level none (won't receive)
    const loggerC = node_forge.log.makeLogger(function (logger, message) {
      captured.push({type: 'C', args: arguments.length});
    });
    node_forge.log.setLevel(loggerC, 'none');
    node_forge.log.addLogger(loggerC);

    const msg = {
      level: 'error',
      category: 'test',
      message: 'error message',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    const a = captured.find(c => c.type === 'A');
    const b = captured.find(c => c.type === 'B');
    const c = captured.find(c => c.type === 'C');

    assert.ok(a, 'Logger A should have been called');
    assert.ok(b, 'Logger B should have been called');
    assert.strictEqual(a.args, 1, 'Logger A should receive only the message');
    assert.strictEqual(b.args, 2, 'Logger B should receive logger and message');
    assert.ok(!c, 'Logger C should NOT have been called');
  });
});

/* -------------------------------------------------------------------------- */
/*  Fresh isolated log instance for the remaining tests                     */
/* -------------------------------------------------------------------------- */

const freshLog = loadFreshLog();
silenceConsoleLogger(freshLog); // keep it quiet for all subsequent tests

describe('log.logMessage (fresh isolated log)', function () {
  let captured; // re‑declare for this suite

  beforeEach(function () {
    captured = [];
  });

  afterEach(function () {
    captured = null;
  });

  it('makeLogger returns a logger with default flags and level "none"', function () {
    const fn = function () {};
    const logger = freshLog.makeLogger(fn);
    assert.strictEqual(logger.flags, 0);
    assert.strictEqual(logger.f, fn);
    assert.strictEqual(logger.level, 'none');
  });

  it('logMessage respects LEVEL_LOCKED flag (should behave like normal)', function () {
    const logger = freshLog.makeLogger(function (logger, message) {
      captured.push(message);
    });
    // set both flags
    logger.flags = freshLog.NO_LEVEL_CHECK | freshLog.LEVEL_LOCKED;
    freshLog.addLogger(logger);
    const msg = {
      level: 'info',
      category: 'flagsTest',
      message: 'message with NO_LEVEL_CHECK + LEVEL_LOCKED',
      arguments: []
    };
    freshLog.logMessage(msg);
    assert.strictEqual(captured.length, 1);
    // because NO_LEVEL_CHECK is set, only one argument is passed internally,
    // but our spy records the message object regardless.
    assert.strictEqual(captured[0].level, 'info');
  });

  it('logger with level "max" receives a lower‑level message', function () {
    const logger = freshLog.makeLogger(function (logger, message) {
      captured.push({args: arguments.length});
    });
    freshLog.setLevel(logger, 'max');
    freshLog.addLogger(logger);
    const msg = {
      level: 'debug',
      category: 'maxLevel',
      message: 'debug message should pass max logger',
      arguments: []
    };
    freshLog.logMessage(msg);
    assert.strictEqual(captured.length, 1);
    assert.strictEqual(captured[0].args, 2, 'should be called with logger and message');
  });

  it('logger with level "none" receives a message also at level "none"', function () {
    const logger = freshLog.makeLogger(function (logger, message) {
      captured.push({args: arguments.length});
    });
    // logger is already at level "none" after makeLogger
    freshLog.addLogger(logger);
    const msg = {
      level: 'none',
      category: 'noneLevel',
      message: 'edge case none level',
      arguments: []
    };
    freshLog.logMessage(msg);
    assert.strictEqual(captured.length, 1);
    assert.strictEqual(captured[0].args, 2);
  });

  it('logMessage works with an empty logger list (no exception, no calls)', function () {
    // No custom logger is added – only the silent console logger (level none)
    const msg = {
      level: 'warning',
      category: 'emptyLoggers',
      message: 'no logger should be invoked',
      arguments: []
    };
    // Should not throw
    assert.doesNotThrow(() => freshLog.logMessage(msg));
    // No captured messages because we never added a spy logger
    // (the console logger is silent)
  });

  it('logMessage tolerates a null `arguments` property', function () {
    const logger = freshLog.makeLogger(function (logger, message) {
      captured.push(message);
    });
    freshLog.setLevel(logger, 'warning');
    freshLog.addLogger(logger);
    const msg = {
      level: 'error',
      category: 'missingArgs',
      message: 'error without arguments property',
      arguments: null
    };
    freshLog.logMessage(msg);
    assert.strictEqual(captured.length, 1);
    assert.strictEqual(captured[0].arguments, null);
  });

  it('logMessage throws when message level is unknown', function () {
    const logger = freshLog.makeLogger(function () {});
    freshLog.addLogger(logger);
    const msg = {
      level: 'unknownLevel',
      category: 'invalid',
      message: 'this should throw',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError|undefined/);
  });

  it('logMessage propagates an exception thrown by the first logger', function () {
    // Logger A – throws
    const loggerA = freshLog.makeLogger(function () {
      throw new Error('boom');
    });
    freshLog.addLogger(loggerA);

    // Logger B – spy
    const spy = {called: false};
    const loggerB = freshLog.makeLogger(function () {
      spy.called = true;
    });
    freshLog.addLogger(loggerB);

    const msg = {
      level: 'warning',
      category: 'exceptionFlow',
      message: 'first logger throws',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /boom/);
    assert.strictEqual(spy.called, false, 'second logger should not be invoked');
  });

  it('logMessage throws when a logger has an invalid level string', function () {
    const logger = freshLog.makeLogger(function () {});
    // Force an invalid level (bypass setLevel which would reject)
    logger.level = 'bogus';
    freshLog.addLogger(logger);
    const msg = {
      level: 'info',
      category: 'invalidLoggerLevel',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError|undefined/);
  });

  it('logMessage throws when logger.f is not a function', function () {
    const badLogger = {flags: 0, f: 42, level: 'debug'};
    freshLog.addLogger(badLogger);
    const msg = {
      level: 'warning',
      category: 'nonFunctionF',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError/);
  });

  it('logMessage throws when logger.f is missing', function () {
    const badLogger = {flags: 0, level: 'debug'};
    freshLog.addLogger(badLogger);
    const msg = {
      level: 'error',
      category: 'missingF',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError/);
  });

  it('logMessage throws when message is missing the level property', function () {
    const logger = freshLog.makeLogger(function () {});
    freshLog.addLogger(logger);
    const msg = {
      category: 'noLevel',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError|undefined/);
  });

  it('logMessage throws when message.level is null', function () {
    const logger = freshLog.makeLogger(function () {});
    freshLog.addLogger(logger);
    const msg = {
      level: null,
      category: 'nullLevel',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError|undefined/);
  });

  it('logMessage throws when a logger entry is null', function () {
    freshLog.addLogger(null); // pushes null into the internal array
    const msg = {
      level: 'debug',
      category: 'nullLogger',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError/);
  });

  it('logMessage throws when a logger entry is a primitive string', function () {
    freshLog.addLogger('notALogger');
    const msg = {
      level: 'info',
      category: 'primitiveLogger',
      message: 'test',
      arguments: []
    };
    assert.throws(() => freshLog.logMessage(msg), /TypeError/);
  });
});
