const assert = require('assert');
const node_forge = require('node-forge');

global.forge = node_forge;

/**
 * Helper to create a logger object that mimics the various shapes used in the
 * original test suite.  The function is executed for each test case so that
 * state does not leak between iterations.
 */
function makeLogger(spec) {
  // `spec` is an object that may contain the properties `flags`, `level`,
  // `f`, and any special behaviour (e.g. frozen, non‑writable, proxy, etc.).
  // We construct the logger according to those instructions.
  if (typeof spec === 'function') {
    // For the few cases where the original test used an IIFE to build a
    // logger (e.g. locked‑then‑unlocked), just call the function.
    return spec();
  }
  // Primitive values are returned as‑is.
  if (spec === null || typeof spec !== 'object') {
    return spec;
  }
  // Normal object – copy the provided properties.
  const logger = {};
  if ('flags' in spec) logger.flags = spec.flags;
  if ('level' in spec) logger.level = spec.level;
  if ('f' in spec) logger.f = spec.f;

  // Apply special modifiers if present.
  if (spec.nonWritable) {
    Object.defineProperty(logger, 'level', {
      value: spec.level,
      writable: false,
      configurable: true
    });
  }
  if (spec.frozen) {
    Object.freeze(logger);
  }
  if (spec.proxy) {
    // `spec.proxy` is a function that receives the target and returns a proxy.
    return spec.proxy(logger);
  }
  return logger;
}

/**
 * The test matrix – each entry describes how to build the logger, the level
 * argument to pass, the expected return value (or an expected error), and a
 * short description.
 */
const testCases = [
  {
    logger: () => null,
    level: 'info',
    expected: false,
    description: 'Logger is null/undefined – function should reject the call and return false.'
  },
  {
    logger: { flags: node_forge.log.LEVEL_LOCKED, level: 'none', f: function () {} },
    level: 'debug',
    expected: false,
    description: 'Logger is locked via LEVEL_LOCKED flag – setLevel must not modify the logger and must return false.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: 'warning',
    expected: true,
    description: 'Valid logger and a valid level name – setLevel should set logger.level to "warning" and return true.'
  },
  {
    logger: { flags: 0, level: 'info', f: function () {} },
    level: 'invalidLevel',
    expected: false,
    description: 'Valid logger but the supplied level does not exist in forge.log.levels – the function must leave logger.level unchanged and return false.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: 'none',
    expected: true,
    description: 'Edge case: setting the logger to the lowest defined level "none" – should succeed and return true.'
  },
  {
    logger: { flags: 0, level: 'error', f: function () {} },
    level: 'INFO',
    expected: false,
    description: 'Level name is case‑sensitive; "INFO" does not match any entry (the correct entry is "info"), so setLevel must return false and not change logger.level.'
  },
  {
    logger: { level: 'none', f: function () {} },
    level: 'debug',
    expected: true,
    description: 'Logger object lacks a `flags` property; function should treat flags as 0, set level to "debug" and return true.'
  },
  {
    logger: { level: 'none', f: function () {} },
    level: 'notalevel',
    expected: false,
    description: 'Logger without `flags` and an invalid level name – function must return false and leave logger.level unchanged.'
  },
  {
    logger: { flags: 4, level: 'none', f: function () {} },
    level: 'info',
    expected: true,
    description: '`flags` contains a bit that is not `LEVEL_LOCKED`; setLevel should succeed and update logger.level to "info".'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: 2,
    expected: false,
    description: 'Level argument is a number, not a string – function must reject it and return false.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: null,
    expected: false,
    description: 'Level argument is `null`; function should return false.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: '',
    expected: false,
    description: 'Empty string is not a valid level – function must return false.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: 'max',
    expected: true,
    description: 'Valid highest level name "max" – setLevel should succeed and return true.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: 'error',
    expected: true,
    description: 'Valid level "error" – function should set logger.level to "error" and return true.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: ' info ',
    expected: false,
    description: 'Level string contains leading/trailing whitespace; exact match fails, so function returns false.'
  },
  {
    // Logger was locked then unlocked via forge.log.lock(logger,false)
    logger: () => {
      const l = { flags: node_forge.log.LEVEL_LOCKED, level: 'none', f: function () {} };
      node_forge.log.lock(l, false);
      return l;
    },
    level: 'warning',
    expected: true,
    description: 'Logger was previously locked, then unlocked via `forge.log.lock(logger,false)`; setLevel should now succeed.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: 'verbose',
    expected: true,
    description: 'Setting logger to another valid level "verbose" – should succeed.'
  },
  {
    logger: { flags: 0, level: 'info', f: function () {} },
    level: 'info',
    expected: true,
    description: 'Calling setLevel with the same current level should still return true (idempotent).'
  },
  {
    logger: {},
    level: 'debug',
    expected: true,
    description: 'Logger is an empty plain object (no flags, no level, no f). Function treats missing flags as 0, sets `level` property and returns true.'
  },
  {
    logger: 5,
    level: 'info',
    expected: true,
    description: 'Logger is a primitive number (truthy). The function treats it as an object, does not detect a lock, finds a valid level and returns true (the level assignment is ignored on a primitive).'
  },
  {
    logger: 'someLogger',
    level: 'debug',
    expected: true,
    description: 'Logger is a primitive string. Same reasoning as with a number – the function returns true for a valid level.'
  },
  {
    logger: true,
    level: 'warning',
    expected: true,
    description: 'Logger is a primitive boolean true. The function returns true for a valid level because property access on a primitive yields undefined and does not throw.'
  },
  {
    logger: {
      flags: 0,
      f: function () {},
      nonWritable: true, // custom marker – will be turned into a non‑writable property below
      level: 'none'
    },
    level: 'error',
    expected: true,
    description: 'Logger has a non‑writable `level` property. `setLevel` returns true because the level string is valid, but the actual `logger.level` remains unchanged ("none").'
  },
  {
    logger: {
      flags: 0,
      level: 'none',
      f: function () {},
      frozen: true
    },
    level: 'info',
    expected: true,
    description: 'Logger object is frozen. The function returns true for a valid level, but the frozen object prevents the `level` property from being updated.'
  },
  {
    logger: {
      proxy: (target) => new Proxy(target, {
        get(t, p) {
          if (p === 'flags') {
            throw new Error('flags error');
          }
          return t[p];
        }
      })
    },
    level: 'verbose',
    expected: 'Error: flags error',
    description: "Logger's `flags` accessor throws an exception. The function should propagate the error."
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: (() => {
      return {
        valueOf() {
          throw new Error('valueOf error');
        }
      };
    })(),
    expected: 'Error: valueOf error',
    description: 'The `level` argument is an object whose `valueOf` throws. The equality check triggers the exception, which should propagate.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: undefined,
    expected: false,
    description: 'Level argument is `undefined`. No matching level is found, so the function returns false.'
  },
  {
    logger: { flags: 0, level: 'none', f: function () {} },
    level: true,
    expected: false,
    description: 'Level argument is a boolean `true`. It does not match any string level, so the function returns false.'
  }
];

describe('log.setLevel', function () {
  let logger;

  // Create a fresh logger before each test so that state does not leak
  beforeEach(function () {
    // a no‑op logging function is sufficient for the tests
    logger = node_forge.log.makeLogger(function () {});
  });

  // Ensure the logger is unlocked after each test
  afterEach(function () {
    node_forge.log.lock(logger, false);
  });

  it('should set a valid level and return true', function () {
    const result = node_forge.log.setLevel(logger, 'info');
    assert.strictEqual(result, true, 'setLevel should return true for a valid level');
    assert.strictEqual(logger.level, 'info', 'logger.level should be updated to the new level');
  });

  it('should return false for an invalid level and leave logger unchanged', function () {
    node_forge.log.setLevel(logger, 'warning');
    const result = node_forge.log.setLevel(logger, 'not-a-level');
    assert.strictEqual(result, false, 'setLevel should return false for an invalid level');
    assert.strictEqual(logger.level, 'warning', 'logger.level should remain unchanged after a failed setLevel');
  });

  it('should not change the level when the logger is locked', function () {
    node_forge.log.setLevel(logger, 'debug');
    node_forge.log.lock(logger, true);
    const result = node_forge.log.setLevel(logger, 'error');
    assert.strictEqual(result, false, 'setLevel should return false when logger is locked');
    assert.strictEqual(logger.level, 'debug', 'logger.level should stay the same when locked');
  });

  it('behaves correctly for all supplied scenarios', function () {
    testCases.forEach((tc) => {
      // Build the logger for this iteration.
      const logger = makeLogger(tc.logger);
      const level = tc.level;

      // Snapshot original level when possible.
      const originalLevel = (logger && typeof logger === 'object')
        ? logger.level
        : undefined;

      // -----------------------------------------------------------------
      // Expected an exception?
      // -----------------------------------------------------------------
      if (typeof tc.expected === 'string' && tc.expected.startsWith('Error')) {
        const expectedMsg = tc.expected.split(': ')[1];
        assert.throws(
          () => node_forge.log.setLevel(logger, level),
          (err) => err instanceof Error && err.message === expectedMsg,
          tc.description
        );
        return;
      }

      // -----------------------------------------------------------------
      // Normal boolean return value.
      // -----------------------------------------------------------------
      const result = node_forge.log.setLevel(logger, level);
      assert.strictEqual(
        result,
        tc.expected,
        `${tc.description} – return value`
      );

      // Verify logger.level when appropriate.
      if (tc.expected === true && logger && typeof logger === 'object') {
        if (typeof level === 'string' && level !== '') {
          const descriptor = Object.getOwnPropertyDescriptor(logger, 'level');
          const isWritable = !descriptor || descriptor.writable !== false;
          const isFrozen = Object.isFrozen(logger);
          if (isWritable && !isFrozen) {
            assert.strictEqual(
              logger.level,
              level,
              `${tc.description} – logger.level should be updated`
            );
          } else {
            assert.strictEqual(
              logger.level,
              originalLevel,
              `${tc.description} – logger.level should remain unchanged (non‑writable/frozen)`
            );
          }
        }
      } else if (tc.expected === false && logger && typeof logger === 'object') {
        assert.strictEqual(
          logger.level,
          originalLevel,
          `${tc.description} – logger.level must remain unchanged on failure`
        );
      }
    });
  });
});
