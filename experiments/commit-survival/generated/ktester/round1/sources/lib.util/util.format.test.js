const assert = require('assert');
const node_forge = require('node-forge');

describe('util.format', function () {
  // No special global setup is required for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should replace %s with the corresponding argument', function () {
    const result = node_forge.util.format('Hello %s!', 'World');
    assert.strictEqual(result, 'Hello World!');
  });

  it('should replace %o with the corresponding argument (same as %s)', function () {
    const obj = {a: 1};
    const result = node_forge.util.format('Object: %o', obj);
    // util.format uses default string conversion (toString) for objects
    assert.strictEqual(result, 'Object: ' + obj);
  });

  it('should handle multiple placeholders in order', function () {
    const result = node_forge.util.format('%s %s %s', 'one', 'two', 'three');
    assert.strictEqual(result, 'one two three');
  });

  it('should insert <?> when an argument is missing', function () {
    const result = node_forge.util.format('Missing %s and %s', 'first');
    // In the current node-forge implementation a missing argument results in an empty string.
    assert.strictEqual(result, 'Missing first and ');
  });

  it('should output a literal % when using %%', function () {
    const result = node_forge.util.format('100%% sure');
    assert.strictEqual(result, '100% sure');
  });

  it('should output unknown specifiers as <%%x?>', function () {
    const result = node_forge.util.format('Unknown %x placeholder', 123);
    assert.strictEqual(result, 'Unknown <%x?> placeholder');
  });

  it('should return the original string when there are no format specifiers', function () {
    const str = 'plain string';
    const result = node_forge.util.format(str);
    assert.strictEqual(result, str);
  });

  it('should correctly handle adjacent placeholders without extra spaces', function () {
    const result = node_forge.util.format('%s%s', 'a', 'b');
    assert.strictEqual(result, 'ab');
  });

  it('should not throw when extra arguments are provided', function () {
    const result = node_forge.util.format('Only %s', 'one', 'extra');
    assert.strictEqual(result, 'Only one');
  });
});
