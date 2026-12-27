const assert = require('assert');
const path = require('path');

/**
 * Helper to get a fresh copy of the node-forge module.
 * This ensures that internal state (e.g., the logger list) is reset
 * between tests.
 */
function freshForge() {
  const forgePath = require.resolve('node-forge');
  delete require.cache[forgePath];
  return require('node-forge');
}

describe('log.makeLogger', function () {
  let forge; // will hold the fresh node-forge instance for each test

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // No global one‑time setup required.
  });

  beforeEach(function () {
    // Load a clean copy of the library before each test.
    forge = freshForge();
  });

  afterEach(function () {
    // Ensure any modifications to the global console are restored.
    // The library may create a fake console when none exists; we simply
    // delete the cached module so the next test gets a clean slate.
    const forgePath = require.resolve('node-forge');
    delete require.cache[forgePath];
  });

  after(function () {
    // No global teardown needed.
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------

  it('should return a logger object with default flags and level "none"', function () {
    const dummyFn = function () {};
    const logger = forge.log.makeLogger(dummyFn);

    // The logger should expose the function we passed.
    assert.strictEqual(logger.f, dummyFn, 'logger.f should be the supplied function');

    // Flags start at 0 (no bits set).
    assert.strictEqual(logger.flags, 0, 'logger.flags should be 0');

    // makeLogger calls setLevel with "none" by default.
    assert.strictEqual(logger.level, 'none', 'logger.level should be "none" after creation');
  });

  it('should allow the logger level to be changed via setLevel', function () {
    const logger = forge.log.makeLogger(() => {});
    const ok = forge.log.setLevel(logger, 'info');

    assert.ok(ok, 'setLevel should return true for a valid level');
    assert.strictEqual(logger.level, 'info', 'logger.level should be updated to "info"');
  });

  it('should invoke the custom logger function when a message is logged', function () {
    // Capture the arguments the custom logger receives.
    let received = null;
    const customLogger = function (loggerObj, message) {
      received = { loggerObj, message };
    };

    // Create and register the logger.
    const logger = forge.log.makeLogger(customLogger);
    forge.log.addLogger(logger);               // <-- register the logger
    forge.log.setLevel(logger, 'error');       // <-- ensure the level allows the message

    // Emit a log entry using the built‑in error level helper.
    forge.log.error('myCategory', 'myMessage', 'extra1', 42);

    // Verify that our custom logger was called.
    assert.ok(received, 'custom logger should have been invoked');

    // Verify the logger object passed is the one we created.
    assert.strictEqual(received.loggerObj, logger, 'logger object should match the created logger');

    // Verify the message payload.
    const msg = received.message;
    assert.strictEqual(msg.level, 'error', 'message.level should be "error"');
    assert.strictEqual(msg.category, 'myCategory', 'message.category should match');
    assert.strictEqual(msg.message, 'myMessage', 'message.message should match');
    assert.deepStrictEqual(msg['arguments'], ['extra1', 42], 'message.arguments should contain extra args');
  });

  it('should respect the NO_LEVEL_CHECK flag (receive all messages regardless of level)', function () {
    let calls = [];
    const customLogger = function (loggerObj, message) {
      calls.push(message.level);
    };

    const logger = forge.log.makeLogger(customLogger);
    forge.log.addLogger(logger);               // <-- register the logger
    // Set logger level to "error" (so normally only error/warning would pass).
    forge.log.setLevel(logger, 'error');

    // First, without the flag – only error messages should be received.
    forge.log.error('cat', 'msg1');
    forge.log.info('cat', 'msg2');
    assert.deepStrictEqual(calls, ['error'], 'only error should be logged without flag');

    // Reset calls and enable NO_LEVEL_CHECK.
    calls = [];
    logger.flags |= forge.log.NO_LEVEL_CHECK;

    // Now all levels should be delivered.
    forge.log.error('cat', 'msg1');
    forge.log.info('cat', 'msg2');
    forge.log.debug('cat', 'msg3');
    assert.deepStrictEqual(calls.sort(), ['debug', 'error', 'info'].sort(),
      'all levels should be logged when NO_LEVEL_CHECK is set');
  });

  it('should call forge.log.setLevel exactly once with (logger, "none")', function () {
    // Arrange: spy on setLevel
    const originalSetLevel = forge.log.setLevel;
    let callCount = 0;
    let receivedArgs = null;
    forge.log.setLevel = function (logger, level) {
      callCount++;
      receivedArgs = [logger, level];
      // mimic original behaviour (return true)
      return originalSetLevel.call(this, logger, level);
    };

    try {
      const dummyFn = function () {};
      const logger = forge.log.makeLogger(dummyFn);

      // Assert that setLevel was called once
      assert.strictEqual(callCount, 1, 'setLevel should be called exactly once');

      // Assert arguments
      assert.strictEqual(receivedArgs[0], logger, 'first argument should be the created logger');
      assert.strictEqual(receivedArgs[1], 'none', 'second argument should be the string "none"');
    } finally {
      // Restore original implementation
      forge.log.setLevel = originalSetLevel;
    }
  });

  it('should propagate an exception thrown by forge.log.setLevel', function () {
    // Arrange: replace setLevel with a throwing stub
    const originalSetLevel = forge.log.setLevel;
    forge.log.setLevel = function () {
      throw new Error('setLevel error');
    };

    try {
      const fn = function () {};
      assert.throws(
        () => forge.log.makeLogger(fn),
        err => err instanceof Error && err.message === 'setLevel error',
        'makeLogger should propagate the error thrown by setLevel'
      );
    } finally {
      // Restore original implementation
      forge.log.setLevel = originalSetLevel;
    }
  });
});
