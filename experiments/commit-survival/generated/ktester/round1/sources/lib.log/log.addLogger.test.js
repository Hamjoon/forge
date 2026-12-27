const assert = require('assert');
const path = require('path');

// Helper to reload the node-forge package fresh for each test
function freshForge() {
  // Resolve the main entry of node-forge
  const forgePath = require.resolve('node-forge');
  const forgeDir = path.dirname(forgePath);

  // Delete the main module and any sub‑modules that belong to node‑forge
  Object.keys(require.cache).forEach((cachedPath) => {
    if (cachedPath === forgePath || cachedPath.startsWith(forgeDir + path.sep)) {
      delete require.cache[cachedPath];
    }
  });

  // Re‑require a clean copy
  return require('node-forge');
}

describe('log.addLogger', function () {
  let forge; // will hold a fresh instance of node‑forge for every test

  // Load a clean copy before each test so internal state (sLoggers, etc.) is reset
  beforeEach(function () {
    forge = freshForge();
  });

  afterEach(function () {
    // No explicit cleanup needed – the next beforeEach will reload a clean module
  });

  it('should register a logger that receives logged messages', function () {
    // Capture messages passed to our custom logger
    const captured = [];

    // Minimal logger object expected by addLogger
    const myLogger = {
      flags: 0,
      f: function (logger, message) {
        captured.push(message);
      }
    };

    // Register the logger and enable it for all levels
    forge.log.addLogger(myLogger);
    // By default makeLogger sets level to 'none', so raise it
    forge.log.setLevel(myLogger, 'debug');

    // Emit a log entry using one of the level helpers
    forge.log.error('myCategory', 'Something went wrong', { code: 123 });

    // Verify that our logger was invoked exactly once
    assert.strictEqual(captured.length, 1, 'logger should have received one message');

    const msg = captured[0];
    // Basic sanity checks on the message object
    assert.strictEqual(msg.level, 'error');
    assert.strictEqual(msg.category, 'myCategory');
    assert.strictEqual(msg.message, 'Something went wrong');
    assert.deepStrictEqual(msg['arguments'], [{ code: 123 }]);
    // Timestamp should be a Date instance
    assert.ok(msg.timestamp instanceof Date);
  });

  it('should allow multiple loggers to receive the same message', function () {
    const receivedA = [];
    const receivedB = [];

    const loggerA = {
      flags: 0,
      f: (logger, message) => receivedA.push(message)
    };
    const loggerB = {
      flags: 0,
      f: (logger, message) => receivedB.push(message)
    };

    // Register both loggers and set their levels high enough
    forge.log.addLogger(loggerA);
    forge.log.addLogger(loggerB);
    forge.log.setLevel(loggerA, 'debug');
    forge.log.setLevel(loggerB, 'debug');

    // Log a warning – both loggers should see it
    forge.log.warning('testCat', 'A warning with %s', 'placeholder');

    assert.strictEqual(receivedA.length, 1, 'loggerA should have one message');
    assert.strictEqual(receivedB.length, 1, 'loggerB should have one message');

    // Ensure both received identical message objects (by value)
    assert.deepStrictEqual(receivedA[0], receivedB[0]);
    assert.strictEqual(receivedA[0].level, 'warning');
    assert.strictEqual(receivedA[0].category, 'testCat');
    assert.strictEqual(receivedA[0].message, 'A warning with %s');
    assert.deepStrictEqual(receivedA[0]['arguments'], ['placeholder']);
  });

  it('should invoke a logger when its level permits the message (basic addition)', function () {
    const calls = [];
    const logger = forge.log.makeLogger((lg, msg) => {
      calls.push({ lg, msg });
    });
    forge.log.setLevel(logger, 'debug');
    forge.log.addLogger(logger);

    forge.log.error('test', 'oops');

    assert.strictEqual(calls.length, 1, 'logger should be called once');
    const msg = calls[0].msg;
    assert.strictEqual(msg.level, 'error');
    assert.strictEqual(msg.category, 'test');
    assert.strictEqual(msg.message, 'oops');
    assert.deepStrictEqual(msg['arguments'], []);
    assert.ok(msg.timestamp instanceof Date);
  });

  it('should call logger regardless of level when NO_LEVEL_CHECK flag is set', function () {
    const calls = [];
    const logger = forge.log.makeLogger((lg, msg) => {
      calls.push(msg);
    });
    // bypass level check
    logger.flags |= forge.log.NO_LEVEL_CHECK;
    // keep level at 'none' (default)
    forge.log.setLevel(logger, 'none');
    forge.log.addLogger(logger);

    forge.log.verbose('test', 'details');

    assert.strictEqual(calls.length, 1, 'logger should be called despite level mismatch');
    assert.strictEqual(calls[0].level, 'verbose');
    assert.strictEqual(calls[0].category, 'test');
    assert.strictEqual(calls[0].message, 'details');
  });

  it('should deliver the same message to multiple registered loggers', function () {
    const receivedA = [];
    const receivedB = [];

    const loggerA = forge.log.makeLogger((lg, msg) => receivedA.push(msg));
    const loggerB = forge.log.makeLogger((lg, msg) => receivedB.push(msg));

    forge.log.setLevel(loggerA, 'debug');
    forge.log.setLevel(loggerB, 'debug');

    forge.log.addLogger(loggerA);
    forge.log.addLogger(loggerB);

    forge.log.info('multi', 'msg');

    assert.strictEqual(receivedA.length, 1, 'loggerA should receive one message');
    assert.strictEqual(receivedB.length, 1, 'loggerB should receive one message');
    assert.deepStrictEqual(receivedA[0], receivedB[0], 'both loggers should receive identical objects');
    assert.strictEqual(receivedA[0].level, 'info');
    assert.strictEqual(receivedA[0].category, 'multi');
    assert.strictEqual(receivedA[0].message, 'msg');
  });

  it('should invoke a logger twice if it is added twice', function () {
    const calls = [];
    const dupLogger = forge.log.makeLogger((lg, msg) => calls.push(msg));
    forge.log.setLevel(dupLogger, 'debug');

    // add twice
    forge.log.addLogger(dupLogger);
    forge.log.addLogger(dupLogger);

    forge.log.debug('dup', 'test');

    assert.strictEqual(calls.length, 2, 'logger should be called twice due to duplicate registration');
    calls.forEach(msg => {
      assert.strictEqual(msg.level, 'debug');
      assert.strictEqual(msg.category, 'dup');
      assert.strictEqual(msg.message, 'test');
    });
  });

  it('should throw when a null logger is added and a message is logged', function () {
    forge.log.addLogger(null);
    assert.throws(() => {
      forge.log.error('x', 'y');
    }, TypeError);
  });

  it('should invoke loggers in the order they were added', function () {
    const order = [];

    const loggerA = forge.log.makeLogger((lg, msg) => order.push('A'));
    const loggerB = forge.log.makeLogger((lg, msg) => order.push('B'));

    forge.log.setLevel(loggerA, 'debug');
    forge.log.setLevel(loggerB, 'debug');

    forge.log.addLogger(loggerA);
    forge.log.addLogger(loggerB);

    forge.log.info('seq', 'msg');

    assert.deepStrictEqual(order, ['A', 'B'], 'loggers should be called in insertion order');
  });

  it('should prevent level changes after a logger is locked', function () {
    const calls = [];
    const logger = forge.log.makeLogger((lg, msg) => calls.push(msg));

    forge.log.setLevel(logger, 'info');
    forge.log.lock(logger); // lock at 'info'

    const changed = forge.log.setLevel(logger, 'debug'); // should fail
    assert.strictEqual(changed, false, 'setLevel should return false when locked');
    assert.strictEqual(logger.level, 'info', 'logger level should remain "info"');

    forge.log.addLogger(logger);
    forge.log.debug('cat', 'msg'); // lower priority than 'info'

    assert.strictEqual(calls.length, 0, 'locked logger should not receive higher‑verbosity messages');
  });

  it('should throw when a logger without an f function is added', function () {
    const logger = { flags: 0 }; // no f
    forge.log.addLogger(logger);
    assert.throws(() => {
      forge.log.error('cat', 'msg');
    }, TypeError);
  });

  it('should throw when a numeric primitive is added as a logger', function () {
    forge.log.addLogger(42);
    assert.throws(() => {
      forge.log.warning('cat', 'msg');
    }, TypeError);
  });

  it('should still invoke a locked logger when NO_LEVEL_CHECK flag is set', function () {
    const calls = [];
    const logger = forge.log.makeLogger((lg, msg) => calls.push(msg.level));

    forge.log.setLevel(logger, 'warning');
    logger.flags |= forge.log.NO_LEVEL_CHECK; // bypass level check
    forge.log.lock(logger); // lock at warning
    forge.log.addLogger(logger);

    // attempt to raise level – should fail but irrelevant due to flag
    forge.log.setLevel(logger, 'debug');

    forge.log.verbose('cat', 'msg'); // lower than warning

    assert.deepStrictEqual(calls, ['verbose'], 'logger should be called despite lock and level mismatch');
  });

  it('should not mutate the logger object when added', function () {
    const logger = forge.log.makeLogger(() => {});
    const before = Object.keys(logger).sort().join(',');
    forge.log.addLogger(logger);
    const after = Object.keys(logger).sort().join(',');
    assert.strictEqual(before, after, 'logger properties should remain unchanged');
  });

  it('should throw when a logger missing the level property is added', function () {
    const calls = [];
    const logger = forge.log.makeLogger((lg, msg) => calls.push(msg));
    delete logger.level; // remove level
    forge.log.addLogger(logger);
    assert.throws(() => {
      forge.log.error('cat', 'msg');
    }, TypeError);
  });

  it('should throw when a logger has an unknown level string', function () {
    const calls = [];
    const logger = forge.log.makeLogger((lg, msg) => calls.push(msg));
    logger.level = 'notalevel'; // invalid
    forge.log.addLogger(logger);
    assert.throws(() => {
      forge.log.warning('cat', 'msg');
    }, TypeError);
  });

  it('should throw when logger.f is not a function', function () {
    const logger = forge.log.makeLogger(() => {});
    logger.f = 'I am not a function';
    forge.log.setLevel(logger, 'debug');
    forge.log.addLogger(logger);
    assert.throws(() => {
      forge.log.info('cat', 'msg');
    }, TypeError);
  });

  it('should propagate errors thrown by a logger\'s flags getter', function () {
    const logger = forge.log.makeLogger(() => {});
    Object.defineProperty(logger, 'flags', {
      get: function () {
        throw new Error('flags access error');
      }
    });
    forge.log.addLogger(logger);
    assert.throws(() => {
      forge.log.error('cat', 'msg');
    }, err => err instanceof Error && err.message === 'flags access error');
  });

  it('should throw when a string primitive is added as a logger', function () {
    forge.log.addLogger('I am a string');
    assert.throws(() => {
      forge.log.warning('cat', 'msg');
    }, TypeError);
  });

  it('should throw when a boolean primitive is added as a logger', function () {
    forge.log.addLogger(true);
    assert.throws(() => {
      forge.log.info('cat', 'msg');
    }, TypeError);
  });
});
