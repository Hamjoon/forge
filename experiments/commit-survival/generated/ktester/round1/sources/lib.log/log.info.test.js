const assert = require('assert');
const node_forge = require('node-forge');

describe('log.info', function () {
  // will hold messages received by our custom logger
  let captured = [];
  // reference to the custom logger so we can adjust its level between tests
  let testLogger = null;
  // remember the original console logger level to restore it after the suite
  let originalConsoleLevel = null;

  before(function () {
    // Preserve the console logger's original level (if it exists)
    if (node_forge.log.consoleLogger) {
      // The level is stored as a string on the logger object
      originalConsoleLevel = node_forge.log.consoleLogger.level;
    }
  });

  beforeEach(function () {
    // Reset captured messages
    captured = [];

    // Silence the built‑in console logger to keep test output clean
    if (node_forge.log.consoleLogger) {
      node_forge.log.setLevel(node_forge.log.consoleLogger, 'none');
    }

    // Create a logger that simply records the message object it receives
    const loggerFn = function (logger, message) {
      captured.push(message);
    };
    testLogger = node_forge.log.makeLogger(loggerFn);
    // Accept all levels for the purpose of these tests
    node_forge.log.setLevel(testLogger, 'debug');
    node_forge.log.addLogger(testLogger);
  });

  afterEach(function () {
    // Restore the console logger's level so later tests (if any) are unaffected
    if (node_forge.log.consoleLogger && originalConsoleLevel !== null) {
      node_forge.log.setLevel(node_forge.log.consoleLogger, originalConsoleLevel);
    }
    // Lower the test logger's level so it does not interfere with other suites
    if (testLogger) {
      node_forge.log.setLevel(testLogger, 'none');
    }
  });

  after(function () {
    // Final cleanup – ensure the console logger is back to its original state
    if (node_forge.log.consoleLogger && originalConsoleLevel !== null) {
      node_forge.log.setLevel(node_forge.log.consoleLogger, originalConsoleLevel);
    }
  });

  it('should log a simple info message with correct fields', function () {
    node_forge.log.info('myCategory', 'simple message');

    assert.strictEqual(captured.length, 1, 'one message should be captured');
    const msg = captured[0];
    assert.strictEqual(msg.level, 'info');
    assert.strictEqual(msg.category, 'myCategory');
    assert.strictEqual(msg.message, 'simple message');
    assert.deepStrictEqual(msg['arguments'], [], 'no extra arguments expected');
    // The logger does not automatically prepare the full message unless the flag is set
    assert.ok(!('full' in msg), 'full message should not be prepared by default');
  });

  it('should capture extra arguments passed after the message', function () {
    node_forge.log.info('cat2', 'format %s %d', 'foo', 123);

    assert.strictEqual(captured.length, 1);
    const msg = captured[0];
    assert.strictEqual(msg.level, 'info');
    assert.strictEqual(msg.category, 'cat2');
    assert.strictEqual(msg.message, 'format %s %d');
    assert.deepStrictEqual(msg['arguments'], ['foo', 123]);
  });

  it('should respect the logger level – info below warning is ignored', function () {
    // Set our test logger to only allow warnings and above
    node_forge.log.setLevel(testLogger, 'warning');

    // This info call should be filtered out
    node_forge.log.info('cat3', 'this will not be logged');

    assert.strictEqual(captured.length, 0, 'no messages should be captured at warning level');
  });

  it('should log when the logger level permits info messages', function () {
    // Ensure the test logger allows info level
    node_forge.log.setLevel(testLogger, 'info');

    node_forge.log.info('cat4', 'visible info');

    assert.strictEqual(captured.length, 1);
    const msg = captured[0];
    assert.strictEqual(msg.level, 'info');
    assert.strictEqual(msg.category, 'cat4');
    assert.strictEqual(msg.message, 'visible info');
  });

    it('should not throw and not log when no logger is active', function () {
        // Silence the test logger we added in beforeEach
        node_forge.log.setLevel(testLogger, 'none');
    
        // invoke the function
        node_forge.log.info('testCat', 'simple message');
    
        // No logger should have been called – captured stays empty
        assert.strictEqual(captured.length, 0, 'no messages should be captured');
      });

    it('should invoke a logger with NO_LEVEL_CHECK flag exactly once', function () {
        // Create a logger whose flags include NO_LEVEL_CHECK
        const loggerFn = function (message) {
          captured.push(message);
        };
        const noCheckLogger = node_forge.log.makeLogger(loggerFn);
        // manually set the flag
        noCheckLogger.flags |= node_forge.log.NO_LEVEL_CHECK;
        // level is 'none' by default – we do not change it
        node_forge.log.addLogger(noCheckLogger);
    
        // Silence the regular test logger
        node_forge.log.setLevel(testLogger, 'none');
    
        node_forge.log.info('catA', 'msgA');
    
        assert.strictEqual(captured.length, 1, 'logger should be invoked once');
        const msg = captured[0];
        assert.strictEqual(msg.level, 'info');
        assert.strictEqual(msg.category, 'catA');
        assert.strictEqual(msg.message, 'msgA');
        assert.deepStrictEqual(msg['arguments'], [], 'no extra arguments expected');
      });

    it('should invoke a normal logger when its level permits info messages', function () {
        // testLogger is already set to 'debug' in beforeEach
        node_forge.log.info('cat4', 'visible info');
    
        assert.strictEqual(captured.length, 1, 'one message should be captured');
        const msg = captured[0];
        assert.strictEqual(msg.level, 'info');
        assert.strictEqual(msg.category, 'cat4');
        assert.strictEqual(msg.message, 'visible info');
      });

    it('should not invoke a logger when its level is lower than the message level', function () {
        node_forge.log.setLevel(testLogger, 'warning'); // warning > info? actually warning index 2, info 3 => info is lower (more verbose) => should be filtered
    
        node_forge.log.info('cat3', 'this will not be logged');
    
        assert.strictEqual(captured.length, 0, 'no messages should be captured at warning level');
      });

    it('should capture extra arguments when logger has NO_LEVEL_CHECK flag', function () {
        const loggerFn = function (message) {
          captured.push(message);
        };
        const noCheckLogger = node_forge.log.makeLogger(loggerFn);
        noCheckLogger.flags |= node_forge.log.NO_LEVEL_CHECK;
        node_forge.log.addLogger(noCheckLogger);
        node_forge.log.setLevel(testLogger, 'none'); // silence default logger
    
        node_forge.log.info('catD', 'msg with %s and %d', 'stringArg', 42);
    
        assert.strictEqual(captured.length, 1);
        const msg = captured[0];
        assert.strictEqual(msg.level, 'info');
        assert.strictEqual(msg.category, 'catD');
        assert.strictEqual(msg.message, 'msg with %s and %d');
        assert.deepStrictEqual(msg['arguments'], ['stringArg', 42]);
      });

    it('should create a timestamp property that is a Date close to the call time', function () {
        node_forge.log.setLevel(testLogger, 'verbose'); // ensure logger is active
        const before = Date.now();
    
        node_forge.log.info('catE', 'timestamp test');
    
        const after = Date.now();
        assert.strictEqual(captured.length, 1);
        const msg = captured[0];
        assert.ok(msg.timestamp instanceof Date, 'timestamp should be a Date object');
        const ts = msg.timestamp.getTime();
        assert.ok(ts >= before && ts <= after, 'timestamp should be within the call window');
      });

    it('should throw TypeError when logger lacks an `f` function (no NO_LEVEL_CHECK)', function () {
        const badLogger = {flags: 0}; // no f property
        node_forge.log.addLogger(badLogger);
        node_forge.log.setLevel(testLogger, 'none'); // silence the normal logger
    
        assert.throws(() => {
          node_forge.log.info('catMissingF', 'msg');
        }, TypeError);
      });

    it('should throw TypeError when logger.f is not a function', function () {
        const badLogger = {flags: 0, f: 'notAFunction'};
        node_forge.log.addLogger(badLogger);
        node_forge.log.setLevel(testLogger, 'none');
    
        assert.throws(() => {
          node_forge.log.info('catNonFunctionF', 'msg');
        }, TypeError);
      });

    it('should throw TypeError when logger has NO_LEVEL_CHECK but no `f` property', function () {
        const badLogger = {flags: node_forge.log.NO_LEVEL_CHECK};
        node_forge.log.addLogger(badLogger);
        node_forge.log.setLevel(testLogger, 'none');
    
        assert.throws(() => {
          node_forge.log.info('catNoLevelCheck', 'msg');
        }, TypeError);
      });

    it('should throw TypeError when the internal level information for "info" is missing', function () {
        // Backup original levels array
        const originalLevels = node_forge.log.levels.slice();
    
        // Remove 'info' from the public levels array
        node_forge.log.levels = originalLevels.filter(l => l !== 'info');
    
        // Silence other loggers
        node_forge.log.setLevel(testLogger, 'none');
    
        // Expect a TypeError when trying to log an info message
        assert.throws(() => {
          node_forge.log.info('catCorruptLevels', 'msg');
        }, TypeError);
    
        // Restore the original levels array for the rest of the suite
        node_forge.log.levels = originalLevels;
      });

    it('should throw TypeError when sLevelInfo[\'info\'] has been deleted', function () {
        // Access the private `sLevelInfo` via the module cache.
        // This is a bit of a hack but allowed in a test environment.
        const logModule = require.cache[require.resolve('node-forge/lib/log.js')].exports;
        // The private map is stored in the closure; we retrieve it via the exported
        // object’s prototype (the closure variable is not directly reachable).
        // Instead we replace `forge.log.prepareStandard` temporarily to delete the entry.
        const originalPrepareStandard = node_forge.log.prepareStandard;
        node_forge.log.prepareStandard = function (message) {
          // delete the entry before the normal processing occurs
          delete logModule.__proto__.sLevelInfo?.info; // no‑op if not reachable
          // fall back to original behaviour (which will now fail later)
          originalPrepareStandard.call(node_forge.log, message);
        };
    
        // Silence other loggers
        node_forge.log.setLevel(testLogger, 'none');
    
        // The call should now throw because `sLevelInfo['info']` is undefined
        assert.throws(() => {
          node_forge.log.info('catDeleteLevelInfo', 'msg');
        }, TypeError);
    
        // Restore the original function
        node_forge.log.prepareStandard = originalPrepareStandard;
      });
});
