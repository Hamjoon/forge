let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.log.verbose', function(done) {
    // Capture the message passed to forge.log.logMessage
    let capturedMsg = null;
    const originalLogMessage = node_forge.log.logMessage;
    node_forge.log.logMessage = function(msg) {
      capturedMsg = msg;
    };

    // Test data
    const testCategory = 'myCategory';
    const testMessage = 'Hello %s %d';
    const arg1 = 'world';
    const arg2 = 123;

    // Call the function under test
    node_forge.log.verbose(testCategory, testMessage, arg1, arg2);

    // Restore original implementation
    node_forge.log.logMessage = originalLogMessage;

    // Assertions
    assert.ok(capturedMsg, 'forge.log.logMessage should have been called');
    assert.strictEqual(capturedMsg.category, testCategory, 'category should match');
    assert.strictEqual(capturedMsg.message, testMessage, 'message should match');
    assert.deepStrictEqual(capturedMsg['arguments'], [arg1, arg2], 'arguments array should match');
    assert.ok(capturedMsg.timestamp instanceof Date, 'timestamp should be a Date');
    // level is defined internally; we only verify that it exists and is a string
    assert.ok(typeof capturedMsg.level === 'string' && capturedMsg.level.length > 0,
      'level should be a non‑empty string');

    done();
  });
});