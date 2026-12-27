const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.at', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer each time
  beforeEach(function () {
    // Initialise the buffer with a known string
    // 'ABC' -> 0x41, 0x42, 0x43
    buffer = new node_forge.util.ByteBuffer('ABC');
  });

  // Runs after each test – clean up references
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return the correct byte value at a given index', function () {
    // at(0) -> 'A' (0x41)
    assert.strictEqual(buffer.at(0), 0x41);
    // at(1) -> 'B' (0x42)
    assert.strictEqual(buffer.at(1), 0x42);
    // at(2) -> 'C' (0x43)
    assert.strictEqual(buffer.at(2), 0x43);
  });

  it('should respect the internal read pointer when accessing bytes', function () {
    // Advance the read pointer by reading one byte
    const firstByte = buffer.getByte(); // consumes 'A'
    assert.strictEqual(firstByte, 0x41);

    // Now the logical start of the buffer is at 'B'
    // at(0) should now refer to 'B'
    assert.strictEqual(buffer.at(0), 0x42);
    // at(1) should refer to 'C'
    assert.strictEqual(buffer.at(1), 0x43);
  });

  it('should return NaN for out‑of‑range indices', function () {
    // Positive out‑of‑range
    assert.ok(Number.isNaN(buffer.at(3)));
    assert.ok(Number.isNaN(buffer.at(100)));

    // Negative index (charCodeAt returns NaN for negative)
    assert.ok(Number.isNaN(buffer.at(-1)));
  });

  it('should work correctly after multiple reads and writes', function () {
    // Consume two bytes
    assert.strictEqual(buffer.getByte(), 0x41); // 'A'
    assert.strictEqual(buffer.getByte(), 0x42); // 'B'

    // Buffer now logically starts at 'C'
    assert.strictEqual(buffer.at(0), 0x43);
    // Out‑of‑range after the read pointer moved
    assert.ok(Number.isNaN(buffer.at(1)));

    // Put a new byte at the end and verify it can be accessed via at()
    buffer.putByte(0x44); // adds 'D' after 'C'
    // The buffer now contains 'C' (read pointer) and 'D' (newly added)
    assert.strictEqual(buffer.at(1), 0x44);
  });

  it('should return the correct byte value for various indices', function () {
    // Table of test cases derived from the JSON specification.
    // Each case contains:
    //   - setup: optional function to mutate the buffer before the check
    //   - i: index passed to `at`
    //   - expected: either a number or the string 'NaN' indicating NaN result
    const cases = [
      // basic indices with read pointer = 0
      { i: 0, expected: 65, description: 'index 0 → A (0x41)' },
      { i: 2, expected: 67, description: 'index 2 → C (0x43)' },
      { i: 3, expected: 'NaN', description: 'out‑of‑range positive index' },
      { i: -1, expected: 'NaN', description: 'negative index' },

      // after consuming one byte, read pointer = 1
      {
        i: 1,
        expected: 67,
        description: 'read pointer advanced, at(1) → original C (0x43)',
        setup: () => { buffer.getByte(); } // consume 'A'
      },

      // non‑integer index – charCodeAt coerces to integer via ToInteger
      { i: 1.9, expected: 66, description: 'non‑integer index 1.9 → B (0x42)' }
    ];

    // Ensure each case works with a fresh buffer.
    const originalData = 'ABC';
    cases.forEach(test => {
      // Re‑create a fresh buffer for every iteration.
      buffer = new node_forge.util.ByteBuffer(originalData);

      // Apply any optional mutation.
      if (typeof test.setup === 'function') {
        test.setup();
      }

      const result = buffer.at(test.i);
      if (test.expected === 'NaN') {
        assert.ok(Number.isNaN(result), `${test.description}: expected NaN`);
      } else {
        assert.strictEqual(
          result,
          test.expected,
          `${test.description}: at(${test.i}) should be ${test.expected}`
        );
      }
    });
  });

  it('should throw TypeError when internal data is not a string', function () {
    // Corrupt the internal data deliberately.
    buffer.data = null;
    assert.throws(
      () => buffer.at(0),
      TypeError,
      'Calling at() with non‑string data should throw TypeError'
    );
  });

  it('should throw TypeError when called with an invalid this context', function () {
    assert.throws(
      () => node_forge.util.ByteBuffer.prototype.at.call(null, 0),
      TypeError,
      'Calling at() with null this should throw TypeError'
    );
  });

  it('should return NaN for any index after the buffer is exhausted', function () {
    // Exhaust the buffer.
    buffer.getByte(); // A
    buffer.getByte(); // B
    buffer.getByte(); // C
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer should be empty now');

    // Any index is now out of range.
    assert.ok(Number.isNaN(buffer.at(0)), 'at(0) after exhaustion should be NaN');
    assert.ok(Number.isNaN(buffer.at(-5)), 'negative index after exhaustion should be NaN');
  });
});
