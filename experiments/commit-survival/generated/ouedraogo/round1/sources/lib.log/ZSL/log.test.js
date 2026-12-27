/**
 * Mocha test suite for the `node-forge/lib/log` module.
 *
 * The tests cover all public APIs and the internal behaviour that can be
 * observed through those APIs.
 *
 * Run with:
 *   mocha log.test.js
 *
 * The test file is completely self‑contained and only uses Node's built‑in
 * `assert` module together with the `node-forge` package.
 */

'use strict';

const assert = require('assert');
const log = require('node-forge/lib/log'); // the module under test

/**
 * Helper logger that records the last message it receives.
 * It will be added once (in a `before` hook) and reused by all tests.
 */
let lastMessage = null;
function recordingFunction(logger, message) {
  // store a shallow copy so tests can mutate `lastMessage` without affecting
  // the original object passed to the logger.
  lastMessage = Object.assign({}, message);
}
const testLogger = log.makeLogger(recordingFunction);

/**
 * Reset the recorded message before each test.
 */
function resetLastMessage() {
  lastMessage = null;
}

/**
 * Because the internal `sLoggers` array is not exported we add the test
 * logger once in a `before` hook and keep it for the whole suite.
 */
before(function () {
  // give the logger the most permissive level so it sees every message
  log.setLevel(testLogger, 'debug');
  log.addLogger(testLogger);
});

/**
 * Clean up after the suite – there is no public API to remove a logger,
 * but resetting the recorded message is enough to avoid cross‑test noise.
 */
afterEach(resetLastMessage);

describe('log module – constants & basic data', function () {
  it('should expose the correct level list', function () {
    const expected = ['none', 'error', 'warning', 'info', 'debug', 'verbose', 'max'];
    assert.deepStrictEqual(log.levels, expected);
  });

  it('should expose the flag constants with the expected bit values', function () {
    // (1 << 1) = 2, (1 << 2) = 4, (1 << 3) = 8
    assert.strictEqual(log.LEVEL_LOCKED, 2);
    assert.strictEqual(log.NO_LEVEL_CHECK, 4);
    assert.strictEqual(log.INTERPOLATE, 8);
  });
});

describe('log.makeLogger / log.setLevel / log.lock', function () {
  it('makeLogger should create a logger with default flags and level "none"', function () {
    const dummy = log.makeLogger(() => {});
    assert.strictEqual(dummy.flags, 0);
    assert.strictEqual(typeof dummy.f, 'function');
    // the default level is set by setLevel inside makeLogger
    assert.strictEqual(dummy.level, 'none');
  });

  it('setLevel should accept valid levels and reject invalid ones', function () {
    const logger = log.makeLogger(() => {});
    const ok = log.setLevel(logger, 'info');
    assert.strictEqual(ok, true);
    assert.strictEqual(logger.level, 'info');

    const notOk = log.setLevel(logger, 'nonexistent');
    assert.strictEqual(notOk, false);
    // level should stay unchanged
    assert.strictEqual(logger.level, 'info');
  });

  it('setLevel should refuse to change a locked logger', function () {
    const logger = log.makeLogger(() => {});
    log.setLevel(logger, 'warning');
    log.lock(logger); // lock it
    const changed = log.setLevel(logger, 'debug');
    assert.strictEqual(changed, false);
    assert.strictEqual(logger.level, 'warning');
  });

  it('lock should set and clear the LEVEL_LOCKED flag', function () {
    const logger = log.makeLogger(() => {});
    assert.strictEqual((logger.flags & log.LEVEL_LOCKED), 0);
    log.lock(logger); // default lock = true
    assert.ok(logger.flags & log.LEVEL_LOCKED);
    log.lock(logger, false); // unlock
    assert.strictEqual((logger.flags & log.LEVEL_LOCKED), 0);
  });
});

describe('log.prepareStandard', function () {
  it('should add a correctly formatted "standard" property', function () {
    const msg = {
      level: 'error',
      category: 'myCat',
      message: 'Something went wrong'
    };
    log.prepareStandard(msg);
    assert.strictEqual(msg.standard, 'ERROR [myCat] Something went wrong');
  });

  it('should not overwrite an existing "standard" property', function () {
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'msg',
      standard: 'PRESET'
    };
    log.prepareStandard(msg);
    assert.strictEqual(msg.standard, 'PRESET');
  });
});

describe('log.prepareFull', function () {
  it('should interpolate message with arguments using forge.util.format', function () {
    const msg = {
      level: 'debug',
      category: 'cat',
      message: 'Hello %s %d',
      arguments: ['world', 42]
    };
    log.prepareFull(msg);
    assert.strictEqual(msg.full, 'Hello world 42');
  });

  it('should handle missing arguments gracefully', function () {
    const msg = {
      level: 'debug',
      category: 'cat',
      message: 'No args here',
      arguments: []
    };
    log.prepareFull(msg);
    assert.strictEqual(msg.full, 'No args here');
  });

  it('should not overwrite an existing "full" property', function () {
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'msg %s',
      arguments: ['ignored'],
      full: 'already set'
    };
    log.prepareFull(msg);
    assert.strictEqual(msg.full, 'already set');
  });
});

describe('log.prepareStandardFull', function () {
  it('should set standardFull to the same value as standard (current implementation)', function () {
    const msg = {
      level: 'warning',
      category: 'cat',
      message: 'Beware!'
    };
    log.prepareStandardFull(msg);
    assert.ok('standardFull' in msg);
    assert.strictEqual(msg.standardFull, 'WARNING [cat] Beware!');
  });

  it('should not overwrite an existing standardFull property', function () {
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'msg',
      standardFull: 'KEEP ME'
    };
    log.prepareStandardFull(msg);
    assert.strictEqual(msg.standardFull, 'KEEP ME');
  });
});

describe('log.logMessage dispatch logic', function () {
  it('should call a logger whose level is >= message level', function () {
    // testLogger is already set to level "debug" (most permissive)
    const message = {
      level: 'error',
      category: 'cat',
      message: 'boom',
      arguments: []
    };
    log.logMessage(message);
    assert.ok(lastMessage);
    assert.strictEqual(lastMessage.level, 'error');
  });

  it('should NOT call a logger when its level is lower than the message level', function () {
    // Create a logger with a restrictive level
    const restrictive = log.makeLogger((l, m) => { assert.fail('Should not be called'); });
    log.setLevel(restrictive, 'none'); // only "none" level (index 0)
    log.addLogger(restrictive);

    // Message with level 'info' (index 3) should be ignored
    const msg = {
      level: 'info',
      category: 'cat',
      message: 'silence',
      arguments: []
    };
    // No assertion inside logger – if it runs the test will fail.
    log.logMessage(msg);
  });

  it('should always call a logger with NO_LEVEL_CHECK flag set', function () {
    const alwaysLogger = log.makeLogger((l, m) => {
      // we only need to know that this function is called
      assert.strictEqual(m.level, 'verbose');
    });
    log.setLevel(alwaysLogger, 'none'); // level would normally block it
    alwaysLogger.flags |= log.NO_LEVEL_CHECK; // enable flag
    log.addLogger(alwaysLogger);

    const msg = {
      level: 'verbose',
      category: 'cat',
      message: 'forced',
      arguments: []
    };
    log.logMessage(msg);
  });
});

describe('log level helper functions (error, warning, …)', function () {
  const levels = ['error', 'warning', 'info', 'debug', 'verbose'];

  levels.forEach(function (lvl) {
    it(`should create a proper message object for log.${lvl}()`, function () {
      // reset captured message
      resetLastMessage();

      // call the level function with a category, a format string and args
      log[lvl]('myCategory', 'Message %s %d', 'test', 7);

      // Ensure a message was received by the test logger
      assert.ok(lastMessage, 'Logger did not receive a message');

      // Verify core properties
      assert.strictEqual(lastMessage.level, lvl);
      assert.strictEqual(lastMessage.category, 'myCategory');
      assert.strictEqual(lastMessage.message, 'Message %s %d');

      // The arguments array should contain the extra parameters
      assert.deepStrictEqual(lastMessage['arguments'], ['test', 7]);

      // timestamp should be a Date instance
      assert.ok(lastMessage.timestamp instanceof Date);
    });
  });
});

describe('log.consoleLogger exposure', function () {
  it('should expose a console logger with level "debug"', function () {
    assert.ok(log.consoleLogger, 'consoleLogger is not defined');
    assert.strictEqual(log.consoleLogger.level, 'debug');
  });

  it('should call the underlying console methods when logging', function () {
    // Temporarily replace console.error to capture output
    const originalError = console.error;
    let capturedArgs = null;
    console.error = function () {
      capturedArgs = Array.from(arguments);
    };

    try {
      // Use the console logger directly
      const msg = {
        level: 'error',
        category: 'test',
        message: 'Console %s',
        arguments: ['logger']
      };
      log.logMessage(msg); // this will go through the console logger

      // The console logger prepares a "standard" string and then calls
      // console.error with it followed by the original arguments.
      assert.ok(capturedArgs, 'console.error was not called');
      const expectedStandard = 'ERROR [test] Console %s';
      assert.strictEqual(capturedArgs[0], expectedStandard);
      assert.deepStrictEqual(capturedArgs.slice(1), ['logger']);
    } finally {
      // Restore original console.error
      console.error = originalError;
    }
  });
});
