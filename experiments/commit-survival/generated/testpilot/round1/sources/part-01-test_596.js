let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.log.warning', function(done) {
    // Save the original logMessage implementation
    const originalLogMessage = node_forge.log.logMessage;

    // Replace it with a spy that validates the message object
    node_forge.log.logMessage = function(msg) {
      try {
        // timestamp should be a Date instance
        assert.ok(msg.timestamp instanceof Date, 'timestamp should be a Date');

        // level should be defined (the actual value depends on forge internals)
        assert.ok(msg.level !== undefined, 'level should be defined');

        // category and message should match the arguments we passed
        assert.strictEqual(msg.category, 'testCategory');
        assert.strictEqual(msg.message, 'testMessage %s %d');

        // extra arguments should be captured in the `arguments` array
        assert.deepStrictEqual(msg.arguments, ['arg1', 42]);

        // Restore the original implementation and finish the test
        node_forge.log.logMessage = originalLogMessage;
        done();
      } catch (err) {
        // Restore before propagating the error
        node_forge.log.logMessage = originalLogMessage;
        done(err);
      }
    };

    // Invoke the function under test
    node_forge.log.warning('testCategory', 'testMessage %s %d', 'arg1', 42);
  });
});