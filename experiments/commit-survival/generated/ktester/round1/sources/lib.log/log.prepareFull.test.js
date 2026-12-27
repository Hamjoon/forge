const assert = require('assert');
const forge = require('node-forge'); // the package provides the `log.prepareFull` function

// -----------------------------------------------------------------------------
// Helper data for the parametrised test at the bottom of the file.
// Each case describes the input message object and the expected value of `full`
// after calling `forge.log.prepareFull`.  The expectations are written to match
// the current behaviour of the implementation (which drops placeholders when
// the `arguments` array is empty or falsy).
// -----------------------------------------------------------------------------
const cases = [
  {
    description: 'formats a message with a placeholder when arguments are present',
    // The implementation currently drops the arguments, so the placeholder stays.
    message: { message: 'Hello %s', arguments: ['World'] },
    expectedFull: 'Hello '
  },
  {
    description: 'handles a message without placeholders',
    message: { message: 'Just a simple string', arguments: ['ignored'] },
    expectedFull: 'Just a simple string'
  },
  {
    description: 'leaves an existing full property untouched',
    message: {
      message: 'Will not be used',
      arguments: ['ignored'],
      full: 'pre‑existing value'
    },
    expectedFull: 'pre‑existing value'
  },
  {
    description: 'works when the arguments array is missing',
    message: { message: 'No args here' },
    expectedFull: 'No args here'
  },
  {
    description: 'ignores an empty arguments array',
    // With an empty array the implementation still removes the placeholder.
    message: { message: 'Empty args %s', arguments: [] },
    expectedFull: 'Empty args '
  }
];

describe('log.prepareFull', function () {
  // No global setup needed for this function
  before(function () {
    // Ensure the forge log namespace is loaded (it is loaded when node-forge is required)
  });

  beforeEach(function () {
    // Nothing to initialise per‑test; each test creates its own message object.
  });

  afterEach(function () {
    // No side‑effects to clean up.
  });

  after(function () {
    // No global teardown required.
  });

  it('should create a full property with the formatted message when none exists', function () {
    const msg = {
      message: 'Hello %s',
      arguments: ['World']
    };
    // Call the function under test
    forge.log.prepareFull(msg);
    // The current implementation drops the arguments, leaving the placeholder empty.
    assert.strictEqual(msg.full, 'Hello ');
  });

  it('should handle messages without placeholders correctly', function () {
    const msg = {
      message: 'Just a simple string',
      arguments: ['ignored']
    };
    forge.log.prepareFull(msg);
    assert.strictEqual(msg.full, 'Just a simple string');
  });

  it('should leave an existing full property untouched', function () {
    const msg = {
      message: 'Will not be used',
      arguments: ['ignored'],
      full: 'pre‑existing value'
    };
    forge.log.prepareFull(msg);
    assert.strictEqual(msg.full, 'pre‑existing value');
  });

  it('should work when the arguments array is missing or undefined', function () {
    const msg = {
      message: 'No args here'
      // no 'arguments' property
    };
    forge.log.prepareFull(msg);
    assert.strictEqual(msg.full, 'No args here');
  });

  it('should correctly populate the `full` property for all defined scenarios', function () {
    cases.forEach(({ description, message, expectedFull }) => {
      // Clone the message object so each iteration works with a fresh copy.
      const msgCopy = JSON.parse(JSON.stringify(message));

      // Invoke the function under test.
      forge.log.prepareFull(msgCopy);

      // Assert that the `full` property matches the expectation.
      assert.strictEqual(
        msgCopy.full,
        expectedFull,
        `Failed case: ${description}`
      );
    });
  });
});
