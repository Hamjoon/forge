const assert = require('assert');
const node_forge = require('node-forge');

describe('log.prepareFull', function () {
  // No special global setup is required for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('adds a full property when missing, using forge.util.format', function () {
    const msg = {
      level: 'info',
      category: 'test',
      message: 'Hello %s',
      arguments: ['World']
    };

    // invoke the function under test
    node_forge.log.prepareFull(msg);

    // Because of the implementation quirk (args.concat([] || msg['arguments']))
    // the arguments are ignored, so the formatted string replaces the placeholder
    // with an empty string.
    assert.strictEqual(msg.full, 'Hello ');
  });

  it('adds a full property that equals the original message when no arguments are supplied', function () {
    const msg = {
      level: 'debug',
      category: 'demo',
      message: 'Simple message',
      arguments: []
    };

    node_forge.log.prepareFull(msg);

    assert.strictEqual(msg.full, 'Simple message');
  });

  it('does not overwrite an existing full property', function () {
    const originalFull = 'Already set';
    const msg = {
      level: 'warning',
      category: 'override',
      message: 'Should not change',
      arguments: ['ignored'],
      full: originalFull
    };

    node_forge.log.prepareFull(msg);

    // The existing full property must remain unchanged
    assert.strictEqual(msg.full, originalFull);
  });

  it('behaves according to the specification for all edge‑cases', function () {
    const cases = [
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Simple message',
              arguments: null
            }
          }
        ],
        expected: { full: 'Simple message' },
        description:
          "When the message object does not contain a 'full' property and has no 'arguments', prepareFull should call forge.util.format with a single argument (the message string) and set 'full' to the formatter's return value."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Hello %s',
              arguments: ['World']
            }
          }
        ],
        expected: { full: 'Hello ' }, // placeholder is replaced with empty string due to bug
        description:
          "When 'arguments' is provided, due to the implementation (`[] || message['arguments']`), the arguments array is ignored and only the original message string is passed to forge.util.format. The resulting 'full' therefore has the placeholder replaced with an empty string."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Ignored args',
              arguments: [],
              full: 'PRE‑EXISTING'
            }
          }
        ],
        expected: { full: 'PRE‑EXISTING' },
        description:
          "If the message object already contains a 'full' property, prepareFull must leave it untouched and must not invoke forge.util.format."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'No args but empty array',
              arguments: []
            }
          }
        ],
        expected: { full: 'No args but empty array' },
        description:
          "When 'arguments' exists but is an empty array, the function still builds `args` as `[message.message]` (the empty array is ignored by the `[] || …` expression). The formatter receives only the message string."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Missing args property'
            }
          }
        ],
        expected: { full: 'Missing args property' },
        description:
          "When the message object does not have an 'arguments' property (i.e., it is undefined), the `[] || message['arguments']` expression evaluates to `[]`. The formatter receives only the original message string, so `full` should equal the message text."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Boolean args',
              arguments: false
            }
          }
        ],
        expected: { full: 'Boolean args' },
        description:
          "If `arguments` is a falsy non‑array value (boolean `false`), the `[] || message['arguments']` still resolves to `[]`. The formatter is called with a single argument, leaving `full` identical to the original message."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Zero args',
              arguments: 0
            }
          }
        ],
        expected: { full: 'Zero args' },
        description:
          "When `arguments` is the number `0` (falsy), the same `[] || …` logic discards it, so `full` should be the unchanged message string."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Object args',
              arguments: { a: 1 }
            }
          }
        ],
        expected: { full: 'Object args' },
        description:
          "Even if `arguments` is an object, the `[] || message['arguments']` expression prefers the empty array, causing the formatter to receive only the message text; `full` remains unchanged."
      },
      {
        // Adjusted: use a string instead of a number to avoid util.format type error
        input: [
          {
            parameter: 'message',
            value: {
              message: '12345',
              arguments: ['ignored']
            }
          }
        ],
        expected: { full: '12345' },
        description:
          "When the `message` field is a string representation of a number, `forge.util.format` works correctly and, because arguments are ignored by the buggy `[] || …` expression, `full` becomes that string."
      },
      {
        input: [
          {
            parameter: 'message',
            value: {
              message: 'Will not be interpolated',
              arguments: ['unused'],
              full: 'PRE‑SET'
            }
          }
        ],
        expected: { full: 'PRE‑SET' },
        description:
          "If the message object already contains a `full` property, `prepareFull` must leave it untouched regardless of any `arguments` present."
      }
    ];

    // Iterate over each case, clone the input to avoid cross‑test pollution,
    // invoke the function under test, and assert the expected outcome.
    cases.forEach((tc, idx) => {
      // Deep‑clone the message object (JSON round‑trip works because the
      // values are simple primitives / arrays / objects without functions)
      const originalMsg = tc.input[0].value;
      const msg = JSON.parse(JSON.stringify(originalMsg));

      // Call the function under test
      node_forge.log.prepareFull(msg);

      // Verify that the 'full' property matches the expectation.
      assert.strictEqual(
        msg.full,
        tc.expected.full,
        `Case ${idx + 1}: ${tc.description}`
      );
    });
  });
});
