const assert = require('assert');
const node_forge = require('node-forge');

describe('log.lock', function () {
  let logger;

  // Create a fresh logger before each test and add it to the internal logger list.
  beforeEach(function () {
    // makeLogger creates a logger with default level 'none' and no flags set.
    logger = node_forge.log.makeLogger(function () {});
    // Register the logger so that other log functions (if any) will see it.
    node_forge.log.addLogger(logger);
  });

  // Clean up the flag modifications after each test.
  afterEach(function () {
    // Ensure the flag is cleared so that subsequent tests start from a known state.
    logger.flags = 0;
  });

  it('should set LEVEL_LOCKED flag when called with no arguments', function () {
    // Pre‑condition: the flag must not be set.
    assert.strictEqual(logger.flags & node_forge.log.LEVEL_LOCKED, 0);

    // Invoke the function under test.
    node_forge.log.lock(logger);

    // Post‑condition: the LEVEL_LOCKED bit must be set.
    assert.ok(logger.flags & node_forge.log.LEVEL_LOCKED);
  });

  it('should set LEVEL_LOCKED flag when called with true', function () {
    node_forge.log.lock(logger, true);
    assert.ok(logger.flags & node_forge.log.LEVEL_LOCKED);
  });

  it('should clear LEVEL_LOCKED flag when called with false', function () {
    // First lock it.
    node_forge.log.lock(logger, true);
    assert.ok(logger.flags & node_forge.log.LEVEL_LOCKED);

    // Then unlock.
    node_forge.log.lock(logger, false);
    assert.strictEqual(logger.flags & node_forge.log.LEVEL_LOCKED, 0);
  });

  // -------------------------------------------------------------------------
  // Data‑driven test cases for various combinations of logger and lock argument
  // -------------------------------------------------------------------------
  const cases = [
    {
      // No lock argument (undefined) – should lock
      input: [{ value: {} }, { value: 'undefined' }],
      expected: `logger.flags === ${node_forge.log.LEVEL_LOCKED}`,
      description: 'undefined lock argument should set LEVEL_LOCKED on a fresh logger'
    },
    {
      // Explicit true – should lock
      input: [{ value: {} }, { value: true }],
      expected: `logger.flags === ${node_forge.log.LEVEL_LOCKED}`,
      description: 'true lock argument should set LEVEL_LOCKED on a fresh logger'
    },
    {
      // Explicit false – should clear (starting from locked)
      input: [{ value: { flags: node_forge.log.LEVEL_LOCKED } }, { value: false }],
      expected: `logger.flags === 0`,
      description: 'false lock argument should clear LEVEL_LOCKED when it is initially set'
    },
    {
      // Null logger – should throw TypeError regardless of lock argument
      input: [{ value: null }, { value: 'undefined' }],
      expected: 'throws TypeError',
      description: 'null logger should cause TypeError'
    },
    {
      // Logger already has other flags – lock should preserve other bits
      input: [{ value: { flags: 0x01 } }, { value: true }],
      expected: `logger.flags === ${0x01 | node_forge.log.LEVEL_LOCKED}`,
      description: 'locking should preserve existing flag bits'
    },
    {
      // Logger already locked – unlocking should only clear LEVEL_LOCKED
      input: [{ value: { flags: 0x01 | node_forge.log.LEVEL_LOCKED } }, { value: false }],
      expected: `logger.flags === 0x01`,
      description: 'unlocking should preserve other flag bits'
    }
  ];

  it('should correctly set or clear LEVEL_LOCKED according to the lock argument', function () {
    cases.forEach(({ input, expected, description }, idx) => {
      // ----- Prepare the logger argument -----
      const loggerSpec = input[0].value; // may be object, {} or null
      let testLogger;
      if (loggerSpec === null) {
        testLogger = null;
      } else {
        // shallow clone to avoid cross‑case pollution
        testLogger = Object.assign({}, loggerSpec);
      }

      // ----- Prepare the lock argument -----
      let lockArg = input[1].value;
      // The JSON uses the string "undefined" to represent an omitted argument.
      if (lockArg === 'undefined') {
        lockArg = undefined;
      }

      // ----- Determine expected outcome -----
      const expectsThrow = /throws\s+TypeError/.test(expected);
      if (expectsThrow) {
        // Expect a TypeError when invoking lock with a null logger.
        assert.throws(() => {
          node_forge.log.lock(testLogger, lockArg);
        }, TypeError, `Case #${idx + 1}: ${description}`);
        return; // continue to next case
      }

      // Extract the numeric flag value from the expected string.
      const match = expected.match(/logger\.flags\s*===\s*(0x[0-9a-fA-F]+|\d+)/);
      assert.ok(match, `Case #${idx + 1}: Unable to parse expected flags from "${expected}"`);
      const expectedFlags = Number(match[1]);

      // ----- Execute the function under test -----
      node_forge.log.lock(testLogger, lockArg);

      // ----- Verify the result -----
      // If the logger object lacked a flags property, lock will have created it.
      // Ensure we read the (possibly newly created) property.
      const actualFlags = testLogger ? testLogger.flags : undefined;
      assert.strictEqual(
        actualFlags,
        expectedFlags,
        `Case #${idx + 1}: ${description} – expected flags ${expectedFlags}, got ${actualFlags}`
      );
    });
  });
});
