const assert = require('assert');
const node_forge = require('node-forge');

describe('log.lock', function () {
  let logger;

  // Suite‑wide initialization
  before(function () {
    // Create a logger that we can reuse across tests.
    // The logging function is a no‑op because we are only interested in flag handling.
    logger = node_forge.log.makeLogger(function () {});
  });

  // Reset state before each individual test
  beforeEach(function () {
    // Clear any flags that may have been set by previous tests.
    logger.flags = 0;
    // Ensure the logger has a level (required for other log operations, though not for lock).
    node_forge.log.setLevel(logger, 'debug');
  });

  afterEach(function () {
    // No external resources need cleanup for these tests.
  });

  after(function () {
    // Nothing to clean up at the suite level.
  });

  it('should set LEVEL_LOCKED flag when called with no lock argument', function () {
    node_forge.log.lock(logger);
    const locked = !!(logger.flags & node_forge.log.LEVEL_LOCKED);
    assert.strictEqual(locked, true);
  });

  it('should set LEVEL_LOCKED flag when lock argument is true', function () {
    node_forge.log.lock(logger, true);
    const locked = !!(logger.flags & node_forge.log.LEVEL_LOCKED);
    assert.strictEqual(locked, true);
  });

  it('should clear LEVEL_LOCKED flag when lock argument is false', function () {
    // First lock the logger, then unlock it.
    node_forge.log.lock(logger, true);
    node_forge.log.lock(logger, false);
    const locked = !!(logger.flags & node_forge.log.LEVEL_LOCKED);
    assert.strictEqual(locked, false);
  });

  it('should not affect other flags when locking or unlocking', function () {
    // Set a different flag manually.
    logger.flags |= node_forge.log.NO_LEVEL_CHECK;

    // Lock the logger and verify both flags.
    node_forge.log.lock(logger);
    const hasNoLevelCheck = !!(logger.flags & node_forge.log.NO_LEVEL_CHECK);
    const hasLocked = !!(logger.flags & node_forge.log.LEVEL_LOCKED);
    assert.strictEqual(hasNoLevelCheck, true);
    assert.strictEqual(hasLocked, true);

    // Unlock the logger and verify that only the LEVEL_LOCKED flag is cleared.
    node_forge.log.lock(logger, false);
    const stillNoLevelCheck = !!(logger.flags & node_forge.log.NO_LEVEL_CHECK);
    const stillLocked = !!(logger.flags & node_forge.log.LEVEL_LOCKED);
    assert.strictEqual(stillNoLevelCheck, true);
    assert.strictEqual(stillLocked, false);
  });
});
