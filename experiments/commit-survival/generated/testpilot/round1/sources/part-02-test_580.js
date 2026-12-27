let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.log.info', function(done) {
    // Save the original logMessage implementation
    const originalLogMessage = node_forge.log.logMessage;

    // Variable to capture the message object passed to logMessage
    let capturedMsg = null;

    // Stub logMessage so we can inspect the argument
    node_forge.log.logMessage = function(msg) {
      capturedMsg = msg;
    };

    // Call the function under test with extra arguments
    node_forge.log.info('myCategory', 'myMessage', 'extra1', 123);

    // Perform assertions
    try {
      // Ensure the stub was invoked
      assert.ok(capturedMsg, 'logMessage should have been called');

      // Verify the core fields
      assert.strictEqual(capturedMsg.category, 'myCategory');
      assert.strictEqual(capturedMsg.message, 'myMessage');

      // Verify the extra arguments are captured correctly
      assert.deepStrictEqual(capturedMsg.arguments, ['extra1', 123]);

      // Verify timestamp is a Date instance
      assert.ok(capturedMsg.timestamp instanceof Date, 'timestamp should be a Date');

      // Verify the level property exists (its actual value depends on forge's internal state)
      assert.ok('level' in capturedMsg, 'level property should be present');

      // Restore the original implementation
      node_forge.log.logMessage = originalLogMessage;
      done();
    } catch (err) {
      // Restore before propagating the error
      node_forge.log.logMessage = originalLogMessage;
      done(err);
    }
  });
});