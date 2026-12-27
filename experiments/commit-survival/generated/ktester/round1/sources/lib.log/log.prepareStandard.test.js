const assert = require('assert');
const node_forge = require('node-forge');

describe('log.prepareStandard', function () {
  // reference to the function under test
  let prepareStandard;

  before(function () {
    // obtain the function after the module has been loaded
    prepareStandard = node_forge.log.prepareStandard;
  });

  beforeEach(function () {
    // nothing special needed before each test for now
  });

  afterEach(function () {
    // no cleanup required after each test
  });

  after(function () {
    // no global teardown needed
  });

  it('should add a standard property with the correct formatted string', function () {
    const message = {
      level: 'error',
      category: 'myCategory',
      message: 'Something went wrong'
    };

    // invoke the function under test
    prepareStandard(message);

    // expected format: LEVEL [category] message
    const expected = 'ERROR [myCategory] Something went wrong';
    assert.strictEqual(message.standard, expected);
  });

  it('should leave an existing standard property untouched', function () {
    const message = {
      level: 'info',
      category: 'cat',
      message: 'Info message',
      standard: 'PRESET STANDARD'
    };

    // invoke the function; it should NOT overwrite the existing property
    prepareStandard(message);

    assert.strictEqual(message.standard, 'PRESET STANDARD');
  });

    it('should format or preserve the `standard` property as specified', function () {
        cases.forEach(({ description, message, expectedStandard }) => {
          // Clone the message to avoid cross‑test side effects (the function mutates it).
          const msgCopy = JSON.parse(JSON.stringify(message));
    
          // Invoke the focal function.
          prepareStandard(msgCopy);
    
          // Verify that the `standard` property matches the expectation.
          assert.strictEqual(
            msgCopy.standard,
            expectedStandard,
            `Failed case: ${description}`
          );
        });
      });
});
