const assert = require('assert');

describe('log.consoleLogger.f', function () {
  // Hold original console methods so we can restore them later
  let originalConsole = {};

  // Captured calls for each console method we care about
  const captured = {
    error: [],
    warn: [],
    info: [],
    debug: [],
    log: [] // fallback for environments without the other methods
  };

  // Helper to replace a console method with a spy that records arguments
  function spyConsoleMethod(name) {
    originalConsole[name] = console[name];
    console[name] = function (...args) {
      captured[name].push(args);
    };
  }

  // Helper to restore a console method to its original implementation
  function restoreConsoleMethod(name) {
    if (originalConsole[name]) {
      console[name] = originalConsole[name];
    }
  }

  // We'll require node-forge **after** we have spied on the console methods,
  // because the forge logger may capture references to console methods at load time.
  let node_forge;

  before(function () {
    // Spy on all console methods that the forge logger may use
    spyConsoleMethod('error');
    spyConsoleMethod('warn');
    spyConsoleMethod('info');
    spyConsoleMethod('debug');
    // In case the fallback path is taken
    spyConsoleMethod('log');

    // Now load the library so it picks up our spied console methods
    node_forge = require('node-forge');
  });

  beforeEach(function () {
    // Reset captured arguments before each test
    captured.error.length = 0;
    captured.warn.length = 0;
    captured.info.length = 0;
    captured.debug.length = 0;
    captured.log.length = 0;
  });

  after(function () {
    // Restore the original console methods so other tests are unaffected
    restoreConsoleMethod('error');
    restoreConsoleMethod('warn');
    restoreConsoleMethod('info');
    restoreConsoleMethod('debug');
    restoreConsoleMethod('log');
  });

  it('should forward an error level message to console.error with proper formatting', function () {
    const logger = node_forge.log.consoleLogger;
    const f = logger.f;

    // Build a message object mimicking what forge.log creates
    const message = {
      level: 'error',
      category: 'myCategory',
      message: 'Something went wrong: %s',
      arguments: ['BAD_INPUT']
    };

    // Invoke the logger function directly
    f(logger, message);

    // Verify that console.error was called exactly once
    assert.strictEqual(captured.error.length, 1, 'console.error should be called once');

    // The first argument is the prepared standard string
    const expectedStandard = 'ERROR [myCategory] Something went wrong: %s';
    assert.strictEqual(captured.error[0][0], expectedStandard, 'standard message format is incorrect');

    // The second argument should be the original argument array element
    assert.strictEqual(captured.error[0][1], 'BAD_INPUT', 'original argument should be passed through');
  });

  it('should forward a debug level message to console.debug with proper formatting', function () {
    const logger = node_forge.log.consoleLogger;
    const f = logger.f;

    const message = {
      level: 'debug',
      category: 'debugCat',
      message: 'Debug value: %d',
      arguments: [42]
    };

    f(logger, message);

    assert.strictEqual(captured.debug.length, 1, 'console.debug should be called once');

    const expectedStandard = 'DEBUG [debugCat] Debug value: %d';
    assert.strictEqual(captured.debug[0][0], expectedStandard, 'standard message format is incorrect');
    assert.strictEqual(captured.debug[0][1], 42, 'original argument should be passed through');
  });

  it('should use console.log fallback when advanced methods are unavailable', function () {
    // Temporarily remove the advanced console methods to force the fallback path
    const savedError = console.error;
    const savedWarn = console.warn;
    const savedInfo = console.info;
    const savedDebug = console.debug;
    delete console.error;
    delete console.warn;
    delete console.info;
    delete console.debug;

    // Call the logger; the implementation checks for method existence at call time,
    // so we don't need to reload the module.
    const logger = node_forge.log.consoleLogger;
    const f = logger.f;

    const message = {
      level: 'info',
      category: 'fallbackCat',
      message: 'Fallback test',
      arguments: []
    };

    f(logger, message);

    // Restore the original methods before assertions
    console.error = savedError;
    console.warn = savedWarn;
    console.info = savedInfo;
    console.debug = savedDebug;

    // The fallback implementation uses console.log and only the standard string
    assert.strictEqual(captured.log.length, 1, 'console.log should be called once in fallback mode');
    const expectedStandard = 'INFO [fallbackCat] Fallback test';
    assert.strictEqual(captured.log[0][0], expectedStandard, 'fallback standard message is incorrect');
  });
});
