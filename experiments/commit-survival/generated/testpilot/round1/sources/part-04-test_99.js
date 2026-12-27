/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.clearItems', function (done) {
    // Save original function to restore later
    const originalCallStorage = forge.util._callStorageFunction;

    // Prepare a capture object
    const capture = { fn: null, args: null, location: null };

    // Stub _callStorageFunction to capture its inputs
    forge.util._callStorageFunction = function (fn, args, location) {
      capture.fn = fn;
      capture.args = args;
      capture.location = location;
    };

    // Define test parameters
    const testApi = 'testApi';
    const testId = 'testId';
    const testLocation = 'session';

    try {
      // Call the function under test – it should not throw
      assert.doesNotThrow(() => {
        forge.util.clearItems(testApi, testId, testLocation);
      }, 'clearItems threw an unexpected exception');

      // The stub should have been called exactly once
      assert.ok(capture.fn, 'The storage function should have been captured');
      assert.strictEqual(
        typeof capture.fn,
        'function',
        'Captured storage function should be a function'
      );

      // Arguments should match the ones we passed
      assert.strictEqual(capture.args[0], testApi, 'First argument (api) should match');
      assert.strictEqual(capture.args[1], testId, 'Second argument (id) should match');
      assert.strictEqual(
        capture.args[2],
        testLocation,
        'Third argument (location) should match'
      );

      // Location argument should be passed through correctly
      assert.strictEqual(
        capture.location,
        testLocation,
        'Location should be passed correctly'
      );
    } finally {
      // Restore original function even if the test fails
      forge.util._callStorageFunction = originalCallStorage;
    }

    done();
  });
});