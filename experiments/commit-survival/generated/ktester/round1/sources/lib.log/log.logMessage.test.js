const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that creates a logger which records the arguments it receives
 * into the supplied `captured` array.
 */
function makeCaptureLogger(captured) {
  return node_forge.log.makeLogger(function () {
    captured.push(Array.from(arguments));
  });
}

// Global containers for the multi‑logger tests
let capturedLow = [];
let capturedMid = [];
let capturedHigh = [];

describe('log.logMessage', function () {
  // Holds messages received by our custom logger (used by most tests)
  let captured = [];
  // Reference to the custom logger we add in each test
  let testLogger = null;

  before(function () {
    // Ensure the built‑in console logger does not interfere with our expectations.
    // Some versions of node‑forge expose a consoleLogger that may be undefined.
    if (node_forge.log.consoleLogger) {
      node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');
    } else {
      // Provide a harmless no‑op console logger so logMessage never tries to call
      // undefined.apply(...)
      node_forge.log.consoleLogger = node_forge.log.makeLogger(() => {});
      node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');
    }

    // -----------------------------------------------------------------
    // Set up the three “permanent” loggers used by the later tests.
    // -----------------------------------------------------------------
    // low – level 'none' (receives only messages with level 'none')
    const loggerLow = node_forge.log.makeLogger((logger, message) => {
      capturedLow.push(message);
    });
    node_forge.log.setLevel(loggerLow, 'none');
    node_forge.log.addLogger(loggerLow);

    // mid – level 'warning' (receives error, warning, none, etc.)
    const loggerMid = node_forge.log.makeLogger((logger, message) => {
      capturedMid.push(message);
    });
    node_forge.log.setLevel(loggerMid, 'warning');
    node_forge.log.addLogger(loggerMid);

    // high – level 'max' (receives everything)
    const loggerHigh = node_forge.log.makeLogger((logger, message) => {
      capturedHigh.push(message);
    });
    node_forge.log.setLevel(loggerHigh, 'max');
    node_forge.log.addLogger(loggerHigh);
  });

  beforeEach(function () {
    // Reset captured messages for the primary test logger
    captured = [];

    // Create a logger that simply pushes the received message into `captured`
    testLogger = node_forge.log.makeLogger((logger, message) => {
      captured.push(message);
    });

    // Give it the most permissive level so it will receive any message
    node_forge.log.setLevel(testLogger, 'debug');

    // Register the logger with the logging system
    node_forge.log.addLogger(testLogger);

    // Reset the multi‑logger capture arrays so each test starts clean
    capturedLow = [];
    capturedMid = [];
    capturedHigh = [];
  });

  afterEach(function () {
    // Disable the test logger for the next test to avoid cross‑test leakage
    if (testLogger) {
      node_forge.log.setLevel(testLogger, 'none');
    }
    captured = [];
  });

  after(function () {
    // Restore the console logger to a harmless state (already set to 'none' in before)
    if (node_forge.log.consoleLogger) {
      node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');
    }
  });

  it('should dispatch a message to a logger whose level permits it', function () {
    const msg = {
      level: 'error',
      category: 'unit-test',
      message: 'Something went wrong',
      arguments: ['extra', 42]
    };

    // Directly invoke the function under test
    node_forge.log.logMessage(msg);

    // Our logger should have received exactly one message
    assert.strictEqual(captured.length, 1);
    // The received message should be the same object (by reference)
    assert.strictEqual(captured[0], msg);
  });

  it('should NOT dispatch a message to a logger whose level is too low', function () {
    // Lower the test logger's level so that it will ignore 'debug' messages
    node_forge.log.setLevel(testLogger, 'warning');

    const msg = {
      level: 'debug',
      category: 'unit-test',
      message: 'Debug info',
      arguments: []
    };

    node_forge.log.logMessage(msg);

    // The logger should not have been called
    assert.strictEqual(captured.length, 0);
  });

  it('should dispatch a message when logger has NO_LEVEL_CHECK flag', function () {
    // Disable the primary test logger so it does not also receive the message
    node_forge.log.setLevel(testLogger, 'none');

    // Create a logger that has the NO_LEVEL_CHECK flag set.
    // The logger may be called with either (logger, message) or just (message).
    const flagLogger = node_forge.log.makeLogger(function () {
      // Normal logger receives (logger, message); NO_LEVEL_CHECK logger receives (message)
      // In either case we want to capture the *message* argument.
      const msgArg = arguments.length === 1 ? arguments[0] : arguments[1];
      captured.push(msgArg);
    });
    // Set its level to the lowest possible so a normal check would block it
    node_forge.log.setLevel(flagLogger, 'none');
    // Apply the flag
    flagLogger.flags |= node_forge.log.NO_LEVEL_CHECK;
    node_forge.log.addLogger(flagLogger);

    const msg = {
      level: 'debug',
      category: 'unit-test',
      message: 'Forced through',
      arguments: []
    };

    node_forge.log.logMessage(msg);

    // Even though the logger's level is 'none', the flag forces the call
    assert.strictEqual(captured.length, 1);
    assert.strictEqual(captured[0], msg);
  });

  it('should do nothing when no loggers are registered', function () {
    const msg = {
      level: 'info',
      category: 'test',
      message: 'no logger',
      arguments: []
    };
    // Silence all known loggers for this isolated test
    node_forge.log.setLevel(testLogger, 'none');
    node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');

    // Direct call – there are no active loggers added in this test
    node_forge.log.logMessage(msg);
    // No exception means pass
    assert.ok(true);
  });

  it('should dispatch to a logger whose level permits the message', function () {
    const captured = [];
    const loggerA = makeCaptureLogger(captured);
    node_forge.log.setLevel(loggerA, 'info'); // level index 3
    node_forge.log.addLogger(loggerA);

    const msg = {
      level: 'warning', // index 2 <= 3
      category: 'test',
      message: 'should log',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(captured.length, 1);
    // loggerA receives (logger, message)
    assert.strictEqual(captured[0].length, 2);
    assert.strictEqual(captured[0][1], msg);
  });

  it('should NOT dispatch to a logger whose level is too low', function () {
    const captured = [];
    const loggerA = makeCaptureLogger(captured);
    node_forge.log.setLevel(loggerA, 'info'); // index 3
    node_forge.log.addLogger(loggerA);

    const msg = {
      level: 'debug', // index 4 > 3
      category: 'test',
      message: 'should NOT log',
      arguments: []
    };
    node_forge.log.logMessage(msg);
    assert.strictEqual(captured.length, 0);
  });

  it('should dispatch when logger has NO_LEVEL_CHECK flag set', function () {
    const captured = [];
    const loggerB = makeCaptureLogger(captured);
    node_forge.log.setLevel(loggerB, 'none'); // lowest level
    loggerB.flags |= node_forge.log.NO_LEVEL_CHECK; // force call
    node_forge.log.addLogger(loggerB);

    const msg = {
      level: 'debug',
      category: 'test',
      message: 'Forced through',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(captured.length, 1);
    // With NO_LEVEL_CHECK the logger receives only the message argument
    assert.strictEqual(captured[0].length, 1);
    assert.strictEqual(captured[0][0], msg);
  });

  it('should call both a normal logger and a NO_LEVEL_CHECK logger', function () {
    const captured = [];

    // loggerA: normal, level 'max' (most permissive)
    const loggerA = makeCaptureLogger(captured);
    node_forge.log.setLevel(loggerA, 'max');
    node_forge.log.addLogger(loggerA);

    // loggerB: NO_LEVEL_CHECK, level irrelevant
    const loggerB = makeCaptureLogger(captured);
    node_forge.log.setLevel(loggerB, 'none');
    loggerB.flags |= node_forge.log.NO_LEVEL_CHECK;
    node_forge.log.addLogger(loggerB);

    const msg = {
      level: 'verbose',
      category: 'test',
      message: 'mixed loggers',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    // Expect two calls, first from loggerA (2 args), then loggerB (1 arg)
    assert.strictEqual(captured.length, 2);
    // loggerA call
    assert.strictEqual(captured[0].length, 2);
    assert.strictEqual(captured[0][1], msg);
    // loggerB call
    assert.strictEqual(captured[1].length, 1);
    assert.strictEqual(captured[1][0], msg);
  });

  it('should dispatch error level to warning and max loggers only', function () {
    const msg = {
      level: 'error',
      category: 'multi',
      message: 'error should reach loggerLow and loggerHigh',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    // loggerLow (level 'none') should NOT be called
    assert.strictEqual(capturedLow.length, 0);
    // loggerMid (warning) should be called
    assert.strictEqual(capturedMid.length, 1);
    assert.strictEqual(capturedMid[0], msg);
    // loggerHigh (max) should be called
    assert.strictEqual(capturedHigh.length, 1);
    assert.strictEqual(capturedHigh[0], msg);
  });

  it('should dispatch verbose level only to max logger', function () {
    const msg = {
      level: 'verbose',
      category: 'multi',
      message: 'verbose reaches only max logger',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(capturedLow.length, 0);
    assert.strictEqual(capturedMid.length, 0);
    assert.strictEqual(capturedHigh.length, 1);
    assert.strictEqual(capturedHigh[0], msg);
  });

  it('should dispatch none level to all normal loggers', function () {
    const msg = {
      level: 'none',
      category: 'multi',
      message: 'none level message should be logged by all normal loggers',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(capturedLow.length, 1);
    assert.strictEqual(capturedMid.length, 1);
    assert.strictEqual(capturedHigh.length, 1);
    assert.strictEqual(capturedLow[0], msg);
    assert.strictEqual(capturedMid[0], msg);
    assert.strictEqual(capturedHigh[0], msg);
  });

  it('should honor NO_LEVEL_CHECK over INTERPOLATE (single‑arg call)', function () {
    const captured = [];
    const loggerC = node_forge.log.makeLogger(function () {
      // Store the raw arguments array for inspection
      captured.push(Array.from(arguments));
    });
    node_forge.log.setLevel(loggerC, 'info');
    loggerC.flags |= node_forge.log.NO_LEVEL_CHECK | node_forge.log.INTERPOLATE;
    node_forge.log.addLogger(loggerC);

    const msg = {
      level: 'info',
      category: 'flags',
      message: 'no‑check + interpolate flags',
      arguments: ['arg1']
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(captured.length, 1);
    // NO_LEVEL_CHECK forces a single‑argument call
    assert.strictEqual(captured[0].length, 1);
    assert.strictEqual(captured[0][0], msg);
  });

  it('should pass both logger and message when only INTERPOLATE flag is set', function () {
    const captured = [];
    const loggerD = node_forge.log.makeLogger(function () {
      captured.push(Array.from(arguments));
    });
    node_forge.log.setLevel(loggerD, 'debug');
    loggerD.flags |= node_forge.log.INTERPOLATE; // no NO_LEVEL_CHECK
    node_forge.log.addLogger(loggerD);

    const msg = {
      level: 'debug',
      category: 'flags',
      message: 'only interpolate flag',
      arguments: []
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(captured.length, 1);
    // Normal call supplies both logger and message
    assert.strictEqual(captured[0].length, 2);
    assert.strictEqual(captured[0][1], msg);
  });

  it('should throw TypeError for a nonexistent level string', function () {
    const msg = {
      level: 'nonexistent',
      category: 'error',
      message: 'invalid level',
      arguments: []
    };
    assert.throws(() => {
      node_forge.log.logMessage(msg);
    }, TypeError);
  });

  it('should throw TypeError when level is null', function () {
    const msg = {
      level: null,
      category: 'error',
      message: 'null level',
      arguments: []
    };
    assert.throws(() => {
      node_forge.log.logMessage(msg);
    }, TypeError);
  });

  it('should pass the exact same message object to all loggers', function () {
    const capturedE = [];
    const capturedF = [];

    const loggerE = node_forge.log.makeLogger((logger, message) => {
      capturedE.push(message);
    });
    const loggerF = node_forge.log.makeLogger((logger, message) => {
      capturedF.push(message);
    });

    // Both loggers are permissive
    node_forge.log.setLevel(loggerE, 'debug');
    node_forge.log.setLevel(loggerF, 'debug');
    node_forge.log.addLogger(loggerE);
    node_forge.log.addLogger(loggerF);

    const msg = {
      level: 'warning',
      category: 'identity',
      message: 'check reference',
      arguments: [1, 2]
    };
    node_forge.log.logMessage(msg);

    assert.strictEqual(capturedE.length, 1);
    assert.strictEqual(capturedF.length, 1);
    // Both received the exact same object (===)
    assert.strictEqual(capturedE[0], msg);
    assert.strictEqual(capturedF[0], msg);
  });
});
