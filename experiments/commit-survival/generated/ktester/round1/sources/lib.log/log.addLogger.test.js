const assert = require('assert');
const forge = require('node-forge');

describe('log.addLogger', function () {
  // variables that will be (re)created for each test
  let mockLogger;
  let capturedMessage;

  // Helper that creates a fresh mock logger
  function createMockLogger() {
    capturedMessage = null;
    return {
      // no flags set – default behaviour (level check will be applied)
      flags: 0,
      // keep a count of how many times this logger was invoked
      callCount: 0,
      f: function (logger, message) {
        // record that the logger was invoked
        this.callCount++;
        // store a shallow copy of the message for assertions
        capturedMessage = Object.assign({}, message);
      }
    };
  }

  beforeEach(function () {
    // Create a new mock logger and register it with the forge log system.
    mockLogger = createMockLogger();
    forge.log.addLogger(mockLogger);
  });

  afterEach(function () {
    // Reset captured values; we cannot purge the internal logger list,
    // but the next test will add its own fresh mock logger.
    capturedMessage = null;
  });

  it('should add a logger that receives log messages', function () {
    // Invoke a log level function – this should eventually call our mock logger.
    forge.log.error('myCategory', 'myMessage', 'extra1', 123);

    // Verify that the mock logger was called exactly once.
    assert.strictEqual(mockLogger.callCount, 1, 'mock logger should be called once');

    // Verify the content of the message object passed to the logger.
    assert.ok(capturedMessage, 'message should be captured');
    assert.strictEqual(capturedMessage.level, 'error');
    assert.strictEqual(capturedMessage.category, 'myCategory');
    assert.strictEqual(capturedMessage.message, 'myMessage');
    // The 'arguments' property holds the extra arguments after the message.
    assert.deepStrictEqual(capturedMessage['arguments'], ['extra1', 123]);
  });

  it('should return undefined when adding a logger', function () {
    const result = forge.log.addLogger(createMockLogger());
    assert.strictEqual(result, undefined, 'addLogger should not return a value');
  });

  it('multiple added loggers should all receive the message', function () {
    // Add a second mock logger.
    const secondLogger = createMockLogger();
    forge.log.addLogger(secondLogger);

    // Log something.
    forge.log.warning('cat2', 'warnMsg');

    // Both loggers should have been called once.
    assert.strictEqual(mockLogger.callCount, 1, 'first logger called once');
    assert.strictEqual(secondLogger.callCount, 1, 'second logger called once');

    // The captured message for the first logger should reflect the warning level.
    assert.strictEqual(capturedMessage.level, 'warning');
    assert.strictEqual(capturedMessage.category, 'cat2');
    assert.strictEqual(capturedMessage.message, 'warnMsg');
  });
});
