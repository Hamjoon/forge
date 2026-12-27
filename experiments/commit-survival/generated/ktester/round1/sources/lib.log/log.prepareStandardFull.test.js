const assert = require('assert');
const node_forge = require('node-forge');

describe('log.prepareStandardFull', function () {
  let log;
  let message;

  // Runs once before all tests
  before(function () {
    // Grab the exported log namespace once
    log = node_forge.log;
  });

  // Runs before each test – create a fresh message object
  beforeEach(function () {
    message = {
      level: 'info',
      category: 'testCategory',
      message: 'Hello %s!',
      arguments: ['World']
      // note: no 'standard' or 'standardFull' keys yet
    };
  });

  // Runs after each test – clean up any properties we may have added
  afterEach(function () {
    // Ensure the message object is returned to a clean state
    delete message.standard;
    delete message.standardFull;
  });

  // Runs once after all tests – nothing special to clean up for this module
  after(function () {
    // No global state to reset in this test suite
  });

  it('should create a standardFull property equal to the standard format when not present', function () {
    // Act
    log.prepareStandardFull(message);

    // Assert that `standard` was created by prepareStandard
    assert.ok('standard' in message, 'standard property should be added');
    // Assert that `standardFull` mirrors `standard`
    assert.strictEqual(message.standardFull, message.standard,
      'standardFull should be identical to standard when full is not prepared');
  });

  it('should leave an existing standardFull property untouched', function () {
    // Arrange – give the message a pre‑existing standardFull
    message.standardFull = 'pre‑existing value';

    // Act
    log.prepareStandardFull(message);

    // Assert – the original value is preserved
    assert.strictEqual(message.standardFull, 'pre‑existing value',
      'existing standardFull should not be overwritten');
    // Also ensure that `standard` is NOT added (function returns early when standardFull exists)
    assert.ok(!('standard' in message),
      'standard property should not be added when standardFull already exists');
  });

  it('should handle all prepareStandardFull edge‑cases as defined in the test matrix', function () {
    // Test matrix (mirrors the JSON supplied in the task description)
    const cases = [
      {
        description: 'Message has no `standard` or `standardFull`. Should create both.',
        input: {
          level: 'info',
          category: 'cat',
          message: 'test'
        },
        expected: {
          standard: 'INFO [cat] test',
          standardFull: 'INFO [cat] test'
        }
      },
      {
        description: 'Message already contains a `standard` but no `standardFull`. Should copy `standard`.',
        input: {
          level: 'warning',
          category: 'cat',
          message: 'msg',
          standard: 'CUSTOM PRESET'
        },
        expected: {
          standard: 'CUSTOM PRESET',
          standardFull: 'CUSTOM PRESET'
        }
      },
      {
        description: 'Message already has `standardFull`. Function must return early.',
        input: {
          level: 'debug',
          category: 'cat',
          message: 'msg',
          standardFull: 'ALREADY SET'
        },
        expected: {
          // only standardFull is expected; `standard` must NOT be added
          standardFull: 'ALREADY SET'
        }
      },
      {
        description: 'Both `standard` and `standardFull` are present. No changes should be made.',
        input: {
          level: 'error',
          category: 'cat',
          message: 'msg',
          standard: 'PRESET',
          standardFull: 'EXISTING'
        },
        expected: {
          standard: 'PRESET',
          standardFull: 'EXISTING'
        }
      }
    ];

    // Iterate over each case, exercising the function and asserting expectations
    cases.forEach(function (tc) {
      // Clone the input object so mutations in one iteration do not affect others
      const msg = JSON.parse(JSON.stringify(tc.input));

      // Act: invoke the function under test
      log.prepareStandardFull(msg);

      // Assert each expected property
      Object.keys(tc.expected).forEach(function (prop) {
        assert.strictEqual(
          msg[prop],
          tc.expected[prop],
          `${tc.description} – expected ${prop} to be "${tc.expected[prop]}"`
        );
      });

      // Additional guard: if `standardFull` was NOT expected, ensure it was NOT added
      if (!('standardFull' in tc.expected)) {
        assert.ok(!('standardFull' in msg),
          `${tc.description} – standardFull should not exist`);
      }

      // If the test case does NOT define an expected `standard`, verify that the
      // function indeed did NOT create it (this is the case where standardFull already existed)
      if (!('standard' in tc.expected)) {
        assert.ok(!('standard' in msg),
          `${tc.description} – standard should not exist`);
      }
    });
  });
});
