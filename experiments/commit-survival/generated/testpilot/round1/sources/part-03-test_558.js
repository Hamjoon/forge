let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.log.prepareStandardFull', function (done) {
    // -----------------------------------------------------------------
    // Helper to create a very small stub that mimics the parts of sinon
    // we need for this test (call counting, reset, restore).
    // -----------------------------------------------------------------
    const createStub = (obj, methodName, impl) => {
      const original = obj[methodName];
      let callCount = 0;

      const stub = function (...args) {
        callCount++;
        return impl.apply(this, args);
      };

      // expose a few helpers used in the test
      stub.calledOnce = () => callCount === 1;
      stub.notCalled = () => callCount === 0;
      stub.resetHistory = () => { callCount = 0; };
      stub.restore = () => { obj[methodName] = original; };

      // replace the real method with our stub
      obj[methodName] = stub;

      // also expose the internal counter for debugging if needed
      stub._getCallCount = () => callCount;

      return stub;
    };

    // -----------------------------------------------------------------
    // Scenario 1: message without `standardFull`
    // -----------------------------------------------------------------
    const msg1 = {};

    // Stub `prepareStandard` to simulate adding a `standard` property
    const prepareStub = createStub(node_forge.log, 'prepareStandard', function (m) {
      m.standard = 'generatedStandard';
    });

    // Call the function under test
    node_forge.log.prepareStandardFull(msg1);

    // Verify that `prepareStandard` was invoked and properties were set correctly
    assert(prepareStub.calledOnce(), 'prepareStandard should be called once when standardFull is missing');
    assert.strictEqual(msg1.standard, 'generatedStandard', 'standard should be set by the stub');
    assert.strictEqual(msg1.standardFull, 'generatedStandard', 'standardFull should be copied from standard');

    // -----------------------------------------------------------------
    // Scenario 2: message already has `standardFull`
    // -----------------------------------------------------------------
    const msg2 = { standard: 'oldStandard', standardFull: 'alreadySet' };
    prepareStub.resetHistory(); // clear call count

    node_forge.log.prepareStandardFull(msg2);

    // In this case `prepareStandard` must NOT be called and values stay unchanged
    assert(prepareStub.notCalled(), 'prepareStandard should not be called when standardFull already exists');
    assert.strictEqual(msg2.standardFull, 'alreadySet', 'standardFull should remain unchanged');
    assert.strictEqual(msg2.standard, 'oldStandard', 'standard should remain unchanged');

    // Clean up: restore the original method
    prepareStub.restore();
    done();
  });
});