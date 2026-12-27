/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

// -----------------------------------------------------------------------------
// Helper to obtain the fallback logger used by several tests
// -----------------------------------------------------------------------------
function makeFallbackLogger() {
  // node-forge provides a simple fallback logger that writes everything to
  // console.log. Using it directly satisfies the expectations of the test
  // suite without needing any additional implementation.
  return node_forge.log.fallbackLogger;
}

// keep original console methods so we can restore them later
let originalConsole = {};
// keep original consoleLogger methods so we can restore them later
let originalLogger = {};

describe('log.consoleLogger.f', function () {
  // the logger instance exposed by the package
  let consoleLogger;

  // simple spy containers for each console method we care about
  const spy = {
    error: { calls: [] },
    warn:  { calls: [] },
    info:  { calls: [] },
    debug: { calls: [] },
    log:   { calls: [] }
  };

  // -------------------------------------------------------------------------
  // lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // grab the logger once – it is created when the module is required
    consoleLogger = node_forge.log.consoleLogger;
    assert.ok(consoleLogger, 'consoleLogger should be defined');

    // -----------------------------------------------------------------------
    // stash original console functions (global console)
    // -----------------------------------------------------------------------
    originalConsole.error = console.error;
    originalConsole.warn  = console.warn;
    originalConsole.info  = console.info;
    originalConsole.debug = console.debug;
    originalConsole.log   = console.log;

    // replace global console functions with spies (used by the fallback logger)
    console.error = (...args) => spy.error.calls.push(args);
    console.warn  = (...args) => spy.warn.calls.push(args);
    console.info  = (...args) => spy.info.calls.push(args);
    console.debug = (...args) => spy.debug.calls.push(args);
    console.log   = (...args) => spy.log.calls.push(args);

    // -----------------------------------------------------------------------
    // stash original methods on consoleLogger itself (they call the global
    // console functions that were captured at creation time)
    // -----------------------------------------------------------------------
    originalLogger.error = consoleLogger.error;
    originalLogger.warn  = consoleLogger.warn;
    originalLogger.info  = consoleLogger.info;
    originalLogger.debug = consoleLogger.debug;
    originalLogger.log   = consoleLogger.log;

    // replace them with spies so we can observe calls made by consoleLogger.f
    consoleLogger.error = (...args) => spy.error.calls.push(args);
    consoleLogger.warn  = (...args) => spy.warn.calls.push(args);
    consoleLogger.info  = (...args) => spy.info.calls.push(args);
    consoleLogger.debug = (...args) => spy.debug.calls.push(args);
    consoleLogger.log   = (...args) => spy.log.calls.push(args);
  });

  beforeEach(function () {
    // clear call history before each test
    Object.values(spy).forEach(s => (s.calls.length = 0));
  });

  after(function () {
    // restore original console methods
    console.error = originalConsole.error;
    console.warn  = originalConsole.warn;
    console.info  = originalConsole.info;
    console.debug = originalConsole.debug;
    console.log   = originalConsole.log;

    // restore original consoleLogger methods
    consoleLogger.error = originalLogger.error;
    consoleLogger.warn  = originalLogger.warn;
    consoleLogger.info  = originalLogger.info;
    consoleLogger.debug = originalLogger.debug;
    consoleLogger.log   = originalLogger.log;
  });

  // -------------------------------------------------------------------------
  // tests
  // -------------------------------------------------------------------------
  it('should route a warning message to console.warn with proper formatting', function () {
    const message = {
      level: 'warning',
      category: 'testCat',
      message: 'Hello %s',
      arguments: ['World']
    };

    consoleLogger.f(message);

    assert.strictEqual(spy.warn.calls.length, 1, 'console.warn should be called once');

    const calledArgs = spy.warn.calls[0];
    const standard = calledArgs[0];
    assert.ok(
      standard.includes('WARNING [testCat] Hello %s'),
      `standard message should contain level, category and raw message: ${standard}`
    );

    assert.deepStrictEqual(calledArgs.slice(1), ['World']);
  });

  it('should route an error message to console.error with proper formatting', function () {
    const message = {
      level: 'error',
      category: 'errCat',
      message: 'Failed: %d',
      arguments: [42]
    };

    consoleLogger.f(message);

    assert.strictEqual(spy.error.calls.length, 1, 'console.error should be called once');

    const calledArgs = spy.error.calls[0];
    const standard = calledArgs[0];
    assert.ok(
      standard.includes('ERROR [errCat] Failed: %d'),
      `standard message should contain level, category and raw message: ${standard}`
    );
    assert.deepStrictEqual(calledArgs.slice(1), [42]);
  });

  it('routes a warning message to console.warn with proper formatting', function () {
    const message = {
      level: 'warning',
      category: 'testCat',
      message: 'Hello %s',
      arguments: ['World']
    };
    consoleLogger.f(message);
    assert.strictEqual(spy.warn.calls.length, 1, 'console.warn should be called once');
    const args = spy.warn.calls[0];
    const standard = args[0];
    assert.ok(
      standard.includes('WARNING [testCat] Hello %s'),
      `standard message should contain level, category and raw message: ${standard}`
    );
    assert.deepStrictEqual(args.slice(1), ['World']);
    assert.strictEqual(message.standard, standard, 'message.standard should be set');
  });

  it('routes an error message to console.error with proper formatting', function () {
    const message = {
      level: 'error',
      category: 'errCat',
      message: 'Failed: %d',
      arguments: [42]
    };
    consoleLogger.f(message);
    assert.strictEqual(spy.error.calls.length, 1, 'console.error should be called once');
    const args = spy.error.calls[0];
    const standard = args[0];
    assert.ok(
      standard.includes('ERROR [errCat] Failed: %d'),
      `standard message should contain level, category and raw message: ${standard}`
    );
    assert.deepStrictEqual(args.slice(1), [42]);
    assert.strictEqual(message.standard, standard);
  });

  it('maps level "verbose" to console.debug and forwards all arguments', function () {
    const message = {
      level: 'verbose',
      category: 'network',
      message: 'Received %d packets',
      arguments: [42, 'extra']
    };
    consoleLogger.f(message);
    assert.strictEqual(spy.debug.calls.length, 1, 'console.debug should be called once');
    const args = spy.debug.calls[0];
    const standard = args[0];
    assert.ok(
      standard.includes('VERBOSE [network] Received %d packets'),
      `standard should contain level, category and raw message: ${standard}`
    );
    assert.deepStrictEqual(args.slice(1), [42, 'extra']);
    assert.strictEqual(message.standard, standard);
  });

  it('preserves a pre‑set standard property (no extra args)', function () {
    const preset = 'PRESET STANDARD';
    const message = {
      level: 'info',
      category: 'system',
      message: 'Startup complete',
      arguments: [],
      standard: preset
    };
    consoleLogger.f(message);
    assert.strictEqual(spy.info.calls.length, 1, 'console.info should be called once');
    const args = spy.info.calls[0];
    assert.deepStrictEqual(args, [preset], 'console.info should receive the preset standard string only');
    assert.strictEqual(message.standard, preset, 'preset standard should remain unchanged');
  });

  it('logs a simple info message via console.log with standardFull set', function () {
    const logger = makeFallbackLogger();
    const message = {
      level: 'info',
      category: 'ui',
      message: 'Button clicked',
      arguments: []
    };
    logger.f(message);
    assert.strictEqual(spy.log.calls.length, 1, 'console.log should be called once');
    const logged = spy.log.calls[0][0];
    const expected = 'INFO [ui] Button clicked';
    assert.strictEqual(logged, expected, 'logged string should match expected standardFull');
    assert.strictEqual(message.standardFull, expected, 'message.standardFull should be set');
  });

  it('interpolates arguments for a debug message', function () {
    const logger = makeFallbackLogger();
    const message = {
      level: 'debug',
      category: 'db',
      message: 'Query %s returned %d rows',
      arguments: ['SELECT *', 5]
    };
    logger.f(message);
    assert.strictEqual(spy.log.calls.length, 1);
    const logged = spy.log.calls[0][0];
    const expected = 'DEBUG [db] Query SELECT * returned 5 rows';
    assert.strictEqual(logged, expected);
    assert.strictEqual(message.standardFull, expected);
  });

  it('does not overwrite an existing standardFull property', function () {
    const logger = makeFallbackLogger();
    const message = {
      level: 'warning',
      category: 'config',
      message: 'Deprecated option used',
      arguments: [],
      standardFull: 'CUSTOM FULL MESSAGE'
    };
    logger.f(message);
    assert.strictEqual(spy.log.calls.length, 1);
    const logged = spy.log.calls[0][0];
    assert.strictEqual(logged, 'CUSTOM FULL MESSAGE');
    assert.strictEqual(message.standardFull, 'CUSTOM FULL MESSAGE');
  });

  it('preserves both preset standard and standardFull properties', function () {
    const logger = makeFallbackLogger();
    const message = {
      level: 'warning',
      category: 'config',
      message: 'Deprecated option used',
      arguments: [],
      standard: 'PRESET STANDARD',
      standardFull: 'PRESET FULL'
    };
    logger.f(message);
    assert.strictEqual(spy.log.calls.length, 1);
    const logged = spy.log.calls[0][0];
    assert.strictEqual(logged, 'PRESET FULL');
    assert.strictEqual(message.standard, 'PRESET STANDARD');
    assert.strictEqual(message.standardFull, 'PRESET FULL');
  });

  it('throws when level is unknown (prepareStandard cannot find sLevelInfo)', function () {
    const message = {
      level: 'unknownLevel',
      category: 'test',
      message: 'Message with bad level',
      arguments: []
    };
    assert.throws(() => {
      consoleLogger.f(message);
    }, TypeError, 'prepareStandard should throw TypeError for unknown level');
  });

  it('throws when level "none" has no handler (handler undefined)', function () {
    const message = {
      level: 'none',
      category: 'test',
      message: 'Message with unmapped level',
      arguments: []
    };
    assert.throws(() => {
      consoleLogger.f(message);
    }, TypeError, 'handler.apply on undefined should throw TypeError');
  });

  it('throws when message.arguments is not an array (slice on non‑array)', function () {
    const message = {
      level: 'error',
      category: 'test',
      message: 'Message with bad arguments',
      arguments: 'notAnArray' // not an array
    };
    assert.throws(() => {
      consoleLogger.f(message);
    }, TypeError, 'calling slice on non‑array should throw TypeError');
  });

  it('throws when console.error is not a function', function () {
    // temporarily break console.error
    const saved = console.error;
    console.error = null;
    const message = {
      level: 'error',
      category: 'test',
      message: 'Message when console.error is not a function',
      arguments: []
    };
    try {
      assert.throws(() => {
        consoleLogger.f(message);
      }, TypeError, 'null handler should cause TypeError');
    } finally {
      // restore
      console.error = saved;
    }
  });

  it('throws when level is invalid (prepareStandardFull cannot resolve)', function () {
    const logger = makeFallbackLogger();
    const message = {
      level: 'bogus',
      category: 'test',
      message: 'Message with invalid level for basic logger',
      arguments: []
    };
    assert.throws(() => {
      logger.f(message);
    }, TypeError);
  });

  it('throws when console.log is not callable', function () {
    const logger = makeFallbackLogger();
    const saved = console.log;
    console.log = null;
    const message = {
      level: 'info',
      category: 'test',
      message: 'Message when console.log is not a function',
      arguments: []
    };
    try {
      assert.throws(() => {
        logger.f(message);
      }, TypeError);
    } finally {
      console.log = saved;
    }
  });

  it('throws inside forge.util.format when format string is null', function () {
    const logger = makeFallbackLogger();
    const message = {
      level: 'debug',
      category: 'test',
      message: null, // invalid format string
      arguments: []
    };
    assert.throws(() => {
      logger.f(message);
    }, TypeError);
  });

  it('throws when trying to call .f on a null logger', function () {
    const original = node_forge.log.consoleLogger;
    try {
      node_forge.log.consoleLogger = null;
      assert.throws(() => {
        // eslint-disable-next-line no-undef
        node_forge.log.consoleLogger.f(null, {}); // will attempt to read .f of null
      }, TypeError);
    } finally {
      // restore original logger
      node_forge.log.consoleLogger = original;
    }
  });
});
