const assert = require('assert');
const node_forge = require('node-forge');

describe('log.setLevel', function () {
  // a dummy logger function that does nothing
  const dummyLogFn = function () {};

  before(function () {
    // No global initialization required for these tests
  });

  beforeEach(function () {
    // Create a fresh logger for each test so state does not leak
    this.logger = node_forge.log.makeLogger(dummyLogFn);
  });

  afterEach(function () {
    // Ensure the logger is unlocked for the next test (in case a test
    // locked it). This also clears the reference.
    if (this.logger) {
      node_forge.log.lock(this.logger, false);
    }
    this.logger = null;
  });

  after(function () {
    // No global cleanup needed
  });

  it('should set a valid level and return true', function () {
    const result = node_forge.log.setLevel(this.logger, 'error');
    assert.strictEqual(result, true, 'setLevel should return true for a valid level');
    assert.strictEqual(this.logger.level, 'error', 'logger.level should be updated to the new level');
  });

  it('should return false for an invalid level and leave logger unchanged', function () {
    // set an initial known level first
    node_forge.log.setLevel(this.logger, 'info');
    const result = node_forge.log.setLevel(this.logger, 'not-a-level');
    assert.strictEqual(result, false, 'setLevel should return false for an unknown level');
    assert.strictEqual(this.logger.level, 'info', 'logger.level should remain unchanged after a failed setLevel');
  });

  it('should not change level when logger is locked', function () {
    // set a known level, then lock the logger
    node_forge.log.setLevel(this.logger, 'warning');
    node_forge.log.lock(this.logger); // lock = true by default

    const result = node_forge.log.setLevel(this.logger, 'debug');
    assert.strictEqual(result, false, 'setLevel should return false when logger is locked');
    assert.strictEqual(this.logger.level, 'warning', 'logger.level should stay at the previous level when locked');
  });

  it('should return false when logger argument is null or undefined', function () {
    const resultNull = node_forge.log.setLevel(null, 'error');
    const resultUndef = node_forge.log.setLevel(undefined, 'error');
    assert.strictEqual(resultNull, false, 'setLevel should return false for a null logger');
    assert.strictEqual(resultUndef, false, 'setLevel should return false for an undefined logger');
  });

    it('should behave according to the exhaustive test case table', function () {
        // Test case table (excerpted from the provided JSON)
        const testCases = [
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "none" } },
              { "parameter": "level", "value": "info" }
            ],
            "expected": { "return": true, "loggerLevel": "info" },
            "description": "Valid logger, not locked, and a level that exists in forge.log.levels."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "none" } },
              { "parameter": "level", "value": "fatal" }
            ],
            "expected": { "return": false, "loggerLevel": "none" },
            "description": "Valid logger, not locked, but the requested level is not defined."
          },
          {
            "input": [
              { "parameter": "logger", "value": null },
              { "parameter": "level", "value": "debug" }
            ],
            "expected": { "return": false, "loggerLevel": null },
            "description": "Logger argument is null."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 2, "level": "warning" } },
              { "parameter": "level", "value": "error" }
            ],
            "expected": { "return": false, "loggerLevel": "warning" },
            "description": "Logger is locked (flags contain forge.log.LEVEL_LOCKED)."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 4, "level": "none" } },
              { "parameter": "level", "value": "debug" }
            ],
            "expected": { "return": true, "loggerLevel": "debug" },
            "description": "Logger has other flags (e.g., NO_LEVEL_CHECK) but is not locked."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 2, "level": "none" } },
              { "parameter": "level", "value": "none" }
            ],
            "expected": { "return": false, "loggerLevel": "none" },
            "description": "Logger is locked and the requested level is the same as the current one."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "level": "none" } },
              { "parameter": "level", "value": "debug" }
            ],
            "expected": { "return": true, "loggerLevel": "debug" },
            "description": "Logger object lacks a 'flags' property (treated as 0)."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "none" } },
              { "parameter": "level", "value": "none" }
            ],
            "expected": { "return": true, "loggerLevel": "none" },
            "description": "Setting the logger to its current level when not locked should still succeed."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "info" } },
              { "parameter": "level", "value": "max" }
            ],
            "expected": { "return": true, "loggerLevel": "max" },
            "description": "Setting to the highest defined level ('max') should succeed."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "warning" } },
              { "parameter": "level", "value": "" }
            ],
            "expected": { "return": false, "loggerLevel": "warning" },
            "description": "Empty string is not a valid level."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "error" } },
              { "parameter": "level", "value": null }
            ],
            "expected": { "return": false, "loggerLevel": "error" },
            "description": "Null level argument is invalid."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 0, "level": "debug" } },
              { "parameter": "level", "value": 2 }
            ],
            "expected": { "return": false, "loggerLevel": "debug" },
            "description": "Numeric level argument does not match any string level."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": 6, "level": "info" } },
              { "parameter": "level", "value": "warning" }
            ],
            "expected": { "return": false, "loggerLevel": "info" },
            "description": "Logger is locked (LEVEL_LOCKED flag) and also has other flags."
          },
          {
            "input": [
              { "parameter": "logger", "value": { "flags": "0", "level": "none" } },
              { "parameter": "level", "value": "error" }
            ],
            "expected": { "return": true, "loggerLevel": "error" },
            "description": "Flags provided as a numeric string are coerced to 0."
          }
        ];
    
        // Iterate over each case and perform the assertions
        testCases.forEach((tc, idx) => {
          // Extract the logger spec and the level argument
          const loggerSpec = tc.input.find(p => p.parameter === 'logger').value;
          const levelArg = tc.input.find(p => p.parameter === 'level').value;
    
          // Build the logger object according to the spec
          let logger;
          if (loggerSpec === null) {
            logger = null;
          } else {
            // Use makeLogger to get a proper logger skeleton (f, flags, level)
            logger = node_forge.log.makeLogger(dummyLogFn);
            // Apply provided flags if present
            if (Object.prototype.hasOwnProperty.call(loggerSpec, 'flags')) {
              logger.flags = loggerSpec.flags;
            }
            // Apply provided level if present
            if (Object.prototype.hasOwnProperty.call(loggerSpec, 'level')) {
              logger.level = loggerSpec.level;
            }
          }
    
          // Call the function under test
          const result = node_forge.log.setLevel(logger, levelArg);
    
          // Verify return value
          assert.strictEqual(
            result,
            tc.expected.return,
            `Case #${idx + 1} (${tc.description}): expected return ${tc.expected.return}`
          );
    
          // Verify logger.level when logger is not null
          if (logger !== null) {
            assert.strictEqual(
              logger.level,
              tc.expected.loggerLevel,
              `Case #${idx + 1} (${tc.description}): expected logger.level to be '${tc.expected.loggerLevel}'`
            );
          } else {
            // When logger is null the expected loggerLevel should also be null
            assert.strictEqual(
              tc.expected.loggerLevel,
              null,
              `Case #${idx + 1} (${tc.description}): expected loggerLevel null for null logger`
            );
          }
        });
      });
});
