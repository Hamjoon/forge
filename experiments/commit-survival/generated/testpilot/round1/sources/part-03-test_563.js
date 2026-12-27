let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.lock', function(done) {
        const logger = node_forge.log;
        const LEVEL_LOCKED = logger.LEVEL_LOCKED;

        // Preserve original flags so we don't affect other tests
        const originalFlags = logger.flags;

        // Start from a known state: unlocked
        logger.flags = originalFlags & ~LEVEL_LOCKED;

        // 1. lock undefined (should lock)
        node_forge.log.lock(logger);
        assert((logger.flags & LEVEL_LOCKED) !== 0, 'logger should be locked when lock is undefined');

        // 2. unlock explicitly
        node_forge.log.lock(logger, false);
        assert((logger.flags & LEVEL_LOCKED) === 0, 'logger should be unlocked when lock is false');

        // 3. lock with true
        node_forge.log.lock(logger, true);
        assert((logger.flags & LEVEL_LOCKED) !== 0, 'logger should be locked when lock is true');

        // Restore original flags
        logger.flags = originalFlags;

        done();
    });
});