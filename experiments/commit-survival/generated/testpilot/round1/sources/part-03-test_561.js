let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.log.debug', function(done) {
    // Save the original logMessage implementation
    const originalLogMessage = node_forge.log.logMessage;
    let capturedMsg = null;

    // Stub logMessage to capture the message object
    node_forge.log.logMessage = function(msg) {
      capturedMsg = msg;
    };

    // Invoke the debug function with a category, a message and extra args
    node_forge.log.debug('myCategory', 'myMessage', 'extra1', 123);

    // Restore the original implementation and run assertions
    try {
      // Ensure the stub was called
      assert.ok(capturedMsg, 'forge.log.logMessage should have been called');

      // Verify the fields of the generated message object
      assert.strictEqual(capturedMsg.category, 'myCategory');
      assert.strictEqual(capturedMsg.message, 'myMessage');
      assert.deepStrictEqual(capturedMsg.arguments, ['extra1', 123]);

      // timestamp should be a Date instance
      assert.ok(capturedMsg.timestamp instanceof Date, 'timestamp should be a Date');

      // level should be defined (debug level)
      assert.ok(capturedMsg.level !== undefined, 'level should be defined');

      done();
    } catch (err) {
      done(err);
    } finally {
      // Restore the original logMessage function regardless of test outcome
      node_forge.log.logMessage = originalLogMessage;
    }
  });
});