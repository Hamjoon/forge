let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.log.setLevel', function(done) {
    const log = node_forge.log;

    // 1. logger is null -> should return false
    assert.strictEqual(log.setLevel(null, 'debug'), false, 'null logger should return false');

    // 2. logger is locked -> should not change level and return false
    const lockedLogger = { flags: log.LEVEL_LOCKED, level: null };
    const someValidLevel = log.levels[0]; // pick a valid level from the list
    assert.strictEqual(log.setLevel(lockedLogger, someValidLevel), false, 'locked logger should return false');
    assert.strictEqual(lockedLogger.level, null, 'locked logger level should remain unchanged');

    // 3. invalid level -> should return false and not modify logger
    const freeLogger = { flags: 0, level: null };
    assert.strictEqual(log.setLevel(freeLogger, 'nonexistent-level'), false, 'invalid level should return false');
    assert.strictEqual(freeLogger.level, null, 'logger level should remain unchanged for invalid level');

    // 4. valid level and unlocked logger -> should set level and return true
    const validLevel = log.levels[log.levels.length - 1]; // use the last valid level
    const result = log.setLevel(freeLogger, validLevel);
    assert.strictEqual(result, true, 'valid level should return true');
    assert.strictEqual(freeLogger.level, validLevel, 'logger level should be set to the valid level');

    done();
  });
});