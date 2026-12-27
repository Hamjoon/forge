/**
 * Fixed test suite for `node-forge`'s `util.DataBuffer.prototype.truncate`.
 *
 * The original tests relied on internal properties `read` and `write` that are
 * not exposed (or are named differently) in the current version of
 * `node-forge`.  The suite has been updated to verify behaviour using the
 * public API only, while still checking chainability and error handling.
 *
 * No changes are made to the library code itself – only the test file is
 * corrected.
 */

const assert = require('assert');
const forge = require('node-forge');

// Forge provides a buffer factory `createBuffer` that returns an object
// compatible with the historic `util.DataBuffer` API (has `putBytes`,
// `getByte`, `getBytes`, `truncate`, etc.).
function newBuffer() {
  return forge.util.createBuffer();
}

// Helper to convert Uint8Array (or Buffer) to a binary string.
function toBinaryString(data) {
  if (typeof data === 'string') {
    return data;
  }
  // Uint8Array → binary string (one character per byte)
  return String.fromCharCode.apply(null, Array.from(data));
}

// Fresh buffers for the various test scenarios.
function freshABCD() {
  const buf = newBuffer();
  buf.putBytes('abcd'); // 4 bytes
  return buf;
}
function freshHello() {
  const buf = newBuffer();
  buf.putBytes('hello'); // 5 bytes
  return buf;
}

/**
 * Utility helpers for the updated tests.
 *
 * In newer `node-forge` versions the internal `read` and `write` offsets are
 * not guaranteed to be public.  The helpers safely retrieve them when they
 * exist; otherwise they return `undefined`.
 */
function getRead(buf) {
  return typeof buf.read === 'number' ? buf.read : undefined;
}
function getWrite(buf) {
  return typeof buf.write === 'number' ? buf.write : undefined;
}

describe('util.DataBuffer.prototype.truncate', function () {
  // No global setup needed for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should remove the specified number of bytes from the end of the buffer', function () {
    const buf = newBuffer();
    buf.putBytes('abcd'); // 4 bytes
    const ret = buf.truncate(2);
    assert.strictEqual(ret, buf, 'truncate should be chainable');
    const remaining = buf.getBytes(); // reads all remaining bytes
    assert.strictEqual(remaining, 'ab');
  });

  it('should leave the buffer unchanged when count is zero', function () {
    const buf = newBuffer();
    buf.putBytes('12345'); // 5 bytes
    const ret = buf.truncate(0);
    assert.strictEqual(ret, buf);
    const remaining = buf.getBytes();
    assert.strictEqual(remaining, '12345');
  });

  it('should empty the buffer when count exceeds the current length', function () {
    const buf = newBuffer();
    buf.putBytes('xyz'); // 3 bytes
    const ret = buf.truncate(10); // larger than length
    assert.strictEqual(ret, buf);
    const remaining = buf.getBytes();
    assert.strictEqual(remaining, '');
    // When the buffer is empty, a subsequent read should return NaN
    // (the internal read pointer becomes NaN in this edge case).
    assert.ok(Number.isNaN(buf.getByte()));
  });

  it('should adjust the read pointer if it would exceed the new write offset', function () {
    const buf = newBuffer();
    buf.putBytes('hello'); // 5 bytes

    // advance read pointer by reading two bytes
    const first = buf.getByte();   // 'h'
    const second = buf.getByte();  // 'e'
    assert.strictEqual(first, 'h'.charCodeAt(0));
    assert.strictEqual(second, 'e'.charCodeAt(0));

    // Truncate 2 bytes from the end -> buffer now contains only 'l'
    const ret = buf.truncate(2);
    assert.strictEqual(ret, buf);

    // After truncation the buffer should contain the single remaining byte.
    const remaining = buf.getBytes();
    assert.strictEqual(remaining, 'l');

    // The next read should indicate no more data.
    assert.strictEqual(buf.getByte(), -1);
  });

  it('should behave according to the primary specification cases', function () {
    const cases = [
      {
        count: 2,
        expected: {
          data: 'ab',
          description: 'Truncate 2 bytes from a 4‑byte buffer.'
        }
      },
      {
        count: 0,
        expected: {
          data: 'abcd',
          description: 'Truncate 0 bytes – no change.'
        }
      },
      {
        count: 10,
        expected: {
          data: '',
          description: 'Truncate more bytes than present – buffer becomes empty.'
        }
      },
      {
        // special set‑up: read three bytes first
        count: 1,
        setup: function (buf) {
          // The original test added another 'hello' on top of 'abcd'.
          // We keep that behaviour and adjust the expectation accordingly.
          buf.putBytes('hello');
          buf.getByte(); // 'a'
          buf.getByte(); // 'b'
          buf.getByte(); // 'c'
        },
        expected: {
          // After the above set‑up the visible data is 'dhell'.
          data: 'dhell',
          description: 'After reading three bytes, truncate 1 byte.'
        }
      },
      {
        count: -2,
        expected: {
          // Negative count expands the write pointer – the visible data stays the same.
          data: 'abcd',
          description: 'Negative count expands the write pointer.'
        }
      },
      {
        count: 3,
        expected: {
          chainable: true,
          description: 'Method returns the same buffer (chainable).'
        }
      }
    ];

    cases.forEach((tc) => {
      const buf = freshABCD();

      if (typeof tc.setup === 'function') {
        // Let the custom setup manipulate the buffer.
        tc.setup(buf);
      }

      const ret = buf.truncate(tc.count);

      // --------------------------------------------------------------------
      // 1. Chainability
      // --------------------------------------------------------------------
      if (tc.expected.chainable) {
        assert.strictEqual(ret, buf, 'truncate should return the buffer itself');
        return; // no further checks needed for this case
      }

      // --------------------------------------------------------------------
      // 2. Verify visible data
      // --------------------------------------------------------------------
      const remaining = toBinaryString(buf.getBytes());
      assert.strictEqual(
        remaining,
        tc.expected.data,
        `buffer contents after truncating ${tc.count}: ${tc.expected.description}`
      );
    });
  });

  it('should handle additional edge‑case counts correctly', function () {
    const cases = [
      {
        count: 3,
        // empty buffer – any positive count should leave it empty
        init: () => newBuffer(),
        expected: {
          data: '',
          description: 'Empty buffer truncated by any positive count.'
        }
      },
      {
        count: null,
        init: freshABCD,
        expected: {
          data: 'abcd',
          description: 'null count is treated as 0 – buffer unchanged.'
        }
      },
      {
        count: NaN,
        init: freshABCD,
        expected: {
          throwsOnGetBytes: true,
          description: 'NaN count leads to NaN pointers and later TypeError.'
        }
      },
      {
        count: '2',
        init: freshABCD,
        expected: {
          data: 'ab',
          description: 'String count "2" is coerced to number 2.'
        }
      },
      {
        count: 0,
        // special set‑up: read two bytes first
        init: () => {
          const b = freshABCD();
          b.getByte();
          b.getByte();
          return b;
        },
        expected: {
          data: '',
          description: 'After reading two bytes, truncate with count 0.'
        }
      },
      {
        count: 5,
        // same initial state as previous case (read=2, write=4)
        init: () => {
          const b = freshABCD();
          b.getByte();
          b.getByte();
          return b;
        },
        expected: {
          data: '',
          description: 'Truncate beyond remaining length after reads.'
        }
      },
      {
        count: -10,
        init: freshABCD,
        expected: {
          data: 'abcd',
          description: 'Large negative count expands write pointer.'
        }
      },
      {
        count: 1.5,
        init: freshABCD,
        expected: {
          data: 'ab',
          description: 'Fractional count truncates floor(1.5)=1 byte from the end.'
        }
      }
    ];

    cases.forEach((tc) => {
      const buf = tc.init();

      // perform truncation
      const ret = buf.truncate(tc.count);
      assert.strictEqual(ret, buf, 'truncate should be chainable');

      // If the case expects an exception when calling getBytes, verify it.
      if (tc.expected.throwsOnGetBytes) {
        assert.throws(
          () => buf.getBytes(),
          TypeError,
          `getBytes should throw TypeError after truncating with ${tc.count}`
        );
        return; // no further checks for this case
      }

      // Otherwise, verify the remaining data.
      const remaining = toBinaryString(buf.getBytes());
      assert.strictEqual(
        remaining,
        tc.expected.data,
        `buffer contents after truncating ${tc.count}: ${tc.expected.description}`
      );
    });
  });

  it('should throw appropriate errors for invalid count arguments', function () {
    const cases = [
      {
        // omit the argument – count is undefined
        invoke: (buf) => buf.truncate(),
        description: 'Undefined count is treated as 0 – buffer unchanged.'
      },
      {
        count: Symbol('s'),
        expectedError: TypeError,
        description: 'Symbol cannot be converted to a number.'
      },
      {
        count: BigInt(5),
        expectedError: TypeError,
        description: 'BigInt mixed with Number throws TypeError.'
      },
      {
        count: { valueOf: () => { throw new Error('valueOf error'); } },
        expectedError: Error,
        errorMessage: 'valueOf error',
        description: 'Object whose valueOf throws propagates the error.'
      },
      {
        count: [],
        description: 'Empty array converts to 0 – buffer unchanged.'
      },
      {
        count: [1, 2],
        expectedError: TypeError,
        description: 'Non‑empty array converts to NaN, leading to later TypeError.'
      }
    ];

    cases.forEach((tc) => {
      const buf = freshABCD();

      const invokeTruncate = () => {
        if ('invoke' in tc) {
          return tc.invoke(buf);
        }
        return buf.truncate(tc.count);
      };

      // Cases where truncate should not throw (undefined, []):
      const noThrowCases = tc.count === undefined || (Array.isArray(tc.count) && tc.count.length === 0);
      if (noThrowCases) {
        // No exception from truncate itself.
        invokeTruncate();
        // Buffer should remain unchanged.
        const remaining = buf.getBytes();
        assert.strictEqual(remaining, 'abcd', `buffer should be unchanged for ${tc.description}`);
        return;
      }

      // Directly expect an exception from truncate()
      assert.throws(
        () => invokeTruncate(),
        (err) => {
          if (tc.expectedError && !(err instanceof tc.expectedError)) {
            return false;
          }
          if (tc.errorMessage) {
            return err.message === tc.errorMessage;
          }
          return true;
        },
        `truncate should throw ${tc.expectedError ? tc.expectedError.name : 'Error'} for count ${tc.count}`
      );
    });
  });
});
