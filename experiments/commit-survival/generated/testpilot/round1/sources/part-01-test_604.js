let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.log.consoleLogger.f', function (done) {
    // Arrange: create a stub logger that records its input
    let called = false;
    let receivedArg = null;
    const fakeLogger = {
      log: function (msg) {
        called = true;
        receivedArg = msg;
      },
    };

    // Act: invoke the consoleLogger.f method with a proper message object
    const testMessage = 'unit-test-message';
    // consoleLogger.f expects an object with a `standard` property
    node_forge.log.consoleLogger.f(fakeLogger, { standard: testMessage });

    // Assert: the fake logger should have been called with the exact message
    assert.strictEqual(called, true, 'logger should have been called');
    assert.strictEqual(
      receivedArg,
      testMessage,
      'logger should receive the correct message'
    );

    done();
  });
});