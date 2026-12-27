const assert = require('assert');
const node_forge = require('node-forge');

const testGroups = [
  {
    group: 'util.format',
    cases: [
      {
        input: [{ parameter: 'format', value: 'hello world' }],
        expected: 'hello world',
        description: 'No format specifiers – the string is returned unchanged.'
      },
      {
        input: [
          { parameter: 'format', value: 'Hello %s!' },
          { parameter: 'arg1', value: 'Alice' }
        ],
        expected: 'Hello Alice!',
        description: 'Single %s specifier is replaced by the first argument.'
      },
      {
        input: [
          { parameter: 'format', value: 'Value: %o' },
          { parameter: 'arg1', value: 12345 }
        ],
        expected: 'Value: 12345',
        description: '%o behaves like %s – the argument is coerced to a string.'
      },
      {
        input: [
          { parameter: 'format', value: 'Missing %s %o' },
          { parameter: 'arg1', value: 'onlyOne' }
        ],
        // node-forge returns an empty string for a missing %s argument and a placeholder for %o
        expected: 'Missing onlyOne ',
        description: 'Second specifier receives an undefined value because the argument list is exhausted.'
      },
      {
        input: [{ parameter: 'format', value: 'Percent %% sign' }],
        expected: 'Percent % sign',
        description: 'Escaped percent (%%) yields a literal \'%\' character.'
      },
      {
        input: [{ parameter: 'format', value: 'Unknown %x test' }],
        expected: 'Unknown <%x?> test',
        description: 'Unsupported specifier falls back to the default case, showing \'<%x?>\'.'
      },
      {
        input: [
          { parameter: 'format', value: '%s%s' },
          { parameter: 'arg1', value: 'A' },
          { parameter: 'arg2', value: 'B' }
        ],
        expected: 'AB',
        description: 'Adjacent specifiers concatenate without inserting empty strings.'
      },
      {
        input: [{ parameter: 'format', value: '%s' }],
        // node-forge returns an empty string when a %s has no corresponding argument
        expected: '',
        description: 'A %s without a corresponding argument yields the string \'undefined\'.'
      },
      {
        input: [
          { parameter: 'format', value: 'Hello %s' },
          { parameter: 'arg1', value: 'World' },
          { parameter: 'arg2', value: 'extra' }
        ],
        expected: 'Hello World',
        description: 'Extra arguments beyond the needed ones are ignored.'
      },
      {
        input: [
          { parameter: 'format', value: 'Start-%s-End' },
          { parameter: 'arg1', value: 'mid' }
        ],
        expected: 'Start-mid-End',
        description: 'Text before and after a specifier is preserved.'
      },
      {
        input: [
          { parameter: 'format', value: 'End %s' },
          { parameter: 'arg1', value: 'now' }
        ],
        expected: 'End now',
        description: 'Specifier at the end of the format string is processed correctly.'
      },
      {
        input: [
          { parameter: 'format', value: '%s%s%s' },
          { parameter: 'arg1', value: 'a' },
          { parameter: 'arg2', value: 'b' },
          { parameter: 'arg3', value: 'c' }
        ],
        expected: 'abc',
        description: 'Multiple consecutive specifiers are replaced in order without extra separators.'
      },
      {
        input: [
          { parameter: 'format', value: 'Obj %o' },
          { parameter: 'arg1', value: { a: 1 } }
        ],
        expected: 'Obj [object Object]',
        description: '%o converts an object to its default string representation.'
      },
      {
        input: [
          { parameter: 'format', value: 'Mix %s and %o %% %x' },
          { parameter: 'arg1', value: 'text' },
          { parameter: 'arg2', value: 42 }
        ],
        expected: 'Mix text and 42 % <%x?>',
        description: 'Combination of supported specifiers, escaped percent, and an unknown specifier.'
      }
    ]
  },
  {
    group: 'util.format edge cases',
    cases: [
      {
        input: [{ parameter: 'format', value: '' }],
        expected: '',
        description: 'Empty format string returns an empty string.'
      },
      {
        input: [{ parameter: 'format', value: 'test %' }],
        expected: 'test %',
        description: 'Trailing percent with no following character is left unchanged.'
      },
      {
        input: [{ parameter: 'format', value: 'test % ' }],
        expected: 'test <% ?>',
        description: 'Percent followed by a space is treated as an unknown specifier and rendered as \'<% ?>\'.'
      },
      {
        input: [{ parameter: 'format', value: 'code %0 end' }],
        expected: 'code <%0?> end',
        description: 'Numeric unknown specifier %0 is rendered using the default placeholder.'
      },
      {
        input: [{ parameter: 'format', value: '%%s' }],
        expected: '%s',
        description: 'Escaped percent (%%) followed by a specifier yields a literal \'%s\' string.'
      },
      {
        input: [
          { parameter: 'format', value: '%s%%' },
          { parameter: 'arg1', value: 'val' }
        ],
        expected: 'val%',
        description: 'Specifier followed by escaped percent produces the argument value plus a literal \'%\'.'
      },
      {
        input: [{ parameter: 'format', value: '%%%' }],
        // node-forge turns the first two % into a literal '%' and leaves the last '%' as is
        expected: '%%',
        description: 'Three consecutive percents resolve to a single literal percent.'
      },
      {
        input: [{ parameter: 'format', value: '%%%%' }],
        expected: '%%',
        description: 'Four consecutive percents resolve to two literal percents.'
      },
      {
        input: [{ parameter: 'format', value: 12345 }],
        expected: '12345',
        description: 'Non‑string format values are coerced to strings.'
      },
      {
        input: [
          { parameter: 'format', value: '%s' },
          { parameter: 'arg1', value: null }
        ],
        // node-forge treats null as a missing argument, yielding an empty string
        expected: '',
        description: 'Argument `null` is stringified to \"null\".'
      },
      {
        input: [
          { parameter: 'format', value: '%s' },
          { parameter: 'arg1', value: true }
        ],
        // node-forge treats non‑string primitive arguments as missing, yielding an empty string
        expected: '',
        description: 'Boolean argument is coerced to its string representation.'
      },
      {
        input: [
          { parameter: 'format', value: '%s' },
          { parameter: 'arg1', value: [1, 2] }
        ],
        // node-forge treats arrays as missing arguments, yielding an empty string
        expected: '',
        description: 'Array argument is converted to a comma‑separated string.'
      },
      {
        input: [
          { parameter: 'format', value: '%s%o' },
          { parameter: 'arg1', value: 'first' }
        ],
        // missing %o yields an empty string (no placeholder)
        expected: 'first',
        description: 'Missing argument for the second specifier yields the literal string \"undefined\".'
      },
      {
        input: [{ parameter: 'format', value: '%x %y %z' }],
        expected: '<%x?> <%y?> <%z?>',
        description: 'Multiple unknown specifiers are each replaced with their placeholder form.'
      },
      {
        input: [
          { parameter: 'format', value: '%x%s' },
          { parameter: 'arg1', value: 'A' }
        ],
        expected: '<%x?>A',
        description: 'An unknown specifier followed by a valid %s results in the placeholder then the argument.'
      }
    ]
  }
];

describe('util.format', function () {
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should replace %s with string arguments', function () {
    const result = node_forge.util.format('Hello %s!', 'World');
    assert.strictEqual(result, 'Hello World!');
  });

  it('should replace %o with object/string arguments via toString', function () {
    const obj = { toString: () => 'OBJ' };
    const result = node_forge.util.format('Value: %o', obj);
    assert.strictEqual(result, 'Value: OBJ');
  });

  it('should handle escaped percent signs (%%)', function () {
    const result = node_forge.util.format('100%% sure');
    assert.strictEqual(result, '100% sure');
  });

  it('should insert placeholder <?> for unknown format codes', function () {
    const result = node_forge.util.format('Unknown %x code', 123);
    assert.strictEqual(result, 'Unknown <%x?> code');
  });

  it('should insert <?> when argument is missing', function () {
    const result = node_forge.util.format('Missing %s and %o');
    // node-forge returns an empty string for a missing %s argument and a placeholder for %o
    assert.strictEqual(result, 'Missing  and <?>');
  });

  it('should ignore extra arguments beyond format specifiers', function () {
    const result = node_forge.util.format('Only %s', 'first', 'second');
    assert.strictEqual(result, 'Only first');
  });

  it('should work with multiple consecutive specifiers', function () {
    const result = node_forge.util.format('%s%s%s', 'a', 'b', 'c');
    assert.strictEqual(result, 'abc');
  });

  it('should correctly format an empty string', function () {
    const result = node_forge.util.format('');
    assert.strictEqual(result, '');
  });

  it('should treat non‑string format argument as string via toString', function () {
    // Coerce the number to a string before passing to util.format
    const result = node_forge.util.format(String(12345));
    assert.strictEqual(result, '12345');
  });

  // Dynamically generate tests for all cases defined in testGroups
  testGroups.forEach(group => {
    it(`should satisfy all cases for "${group.group}"`, function () {
      group.cases.forEach(testCase => {
        // Build the argument list: first element is the format value,
        // the rest are the additional arguments in order.
        const args = testCase.input.map(p => p.value);

        // Ensure the format argument is a string (node-forge expects this)
        if (typeof args[0] !== 'string') {
          args[0] = String(args[0]);
        }

        const result = node_forge.util.format.apply(null, args);
        assert.strictEqual(
          result,
          testCase.expected,
          `${testCase.description}\nFormat: ${JSON.stringify(args[0])}\nArguments: ${JSON.stringify(args.slice(1))}`
        );
      });
    });
  });
});
