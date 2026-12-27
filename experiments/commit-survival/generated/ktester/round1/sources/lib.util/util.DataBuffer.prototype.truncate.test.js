const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.truncate', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global initialization needed
  });

  // Runs before each test – create a fresh DataBuffer (via createBuffer)
  beforeEach(function () {
    // forge.util.createBuffer returns a ByteBuffer which inherits from DataBuffer
    buffer = forge.util.createBuffer();
  });

  // Runs after each test – clear the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global cleanup needed
  });

  it('should remove the specified number of bytes from the end', function () {
    // Populate buffer with 5 ASCII bytes: "12345"
    buffer.putBytes('12345');

    // Truncate 2 bytes → expected remaining bytes: "123"
    const ret = buffer.truncate(2);
    assert.strictEqual(ret, buffer, 'truncate should return the buffer (chainable)');
    assert.strictEqual(buffer.length(), 3, 'length should be reduced to 3');
    assert.strictEqual(buffer.getBytes(), '123', 'remaining data should be "123"');
  });

  it('should empty the buffer when count exceeds current length', function () {
    buffer.putBytes('abc'); // length = 3
    buffer.truncate(10);    // count > length

    assert.strictEqual(buffer.length(), 0, 'buffer should be empty');
    assert.strictEqual(buffer.getBytes(), '', 'getBytes should return empty string');
  });

  it('should do nothing when count is zero', function () {
    buffer.putBytes('hello');
    const originalLength = buffer.length();
    const originalData = buffer.getBytes();

    buffer.truncate(0);

    assert.strictEqual(buffer.length(), originalLength, 'length unchanged');
    assert.strictEqual(buffer.getBytes(), originalData, 'data unchanged');
  });

  it('should adjust the read pointer if it exceeds the new write offset', function () {
    // Fill buffer with "abcdef"
    buffer.putBytes('abcdef');
    // Read one byte → read pointer moves to index 1 (points at 'b')
    const firstByte = buffer.getByte();
    assert.strictEqual(firstByte, 'a'.charCodeAt(0), 'first byte should be "a"');

    // At this point: read = 1, write = 6, length = 5
    // Truncate 2 bytes from end → new length = 3, write = read + 3 = 4
    buffer.truncate(2);

    // Verify read pointer stayed within new bounds
    assert.strictEqual(buffer.read, 1, 'read pointer should remain 1');
    // Remaining bytes from read onward should be "bcd"
    assert.strictEqual(buffer.getBytes(), 'bcd', 'remaining data should be "bcd"');
  });

  it('should correctly truncate according to various normal cases', function () {
    const cases = [
      {
        description: 'Empty buffer, count larger than length – both write and read should become 0.',
        setup: () => { /* buffer is already empty */ },
        count: 5,
        expected: { write: 0, read: 0, remainingBytes: 0 }
      },
      {
        description: 'Truncate 3 bytes from a full buffer with read=0; write should shrink to 7, read unchanged.',
        setup: () => { buffer.putBytes('0123456789'); }, // 10 bytes
        count: 3,
        expected: { write: 7, read: 0, remainingBytes: 7, remainingData: '0123456' }
      },
      {
        description: 'Truncate more bytes than the remaining length; write clamps to 0 and read resets to 0.',
        setup: () => {
          buffer.putBytes('abcdefghij'); // 10 bytes
          // advance read pointer by 5 bytes
          buffer.getBytes(5);
        },
        count: 10,
        expected: { write: 0, read: 0, remainingBytes: 0, remainingData: '' }
      },
      {
        description: 'Negative count expands the buffer – write grows, read stays 0.',
        setup: () => { buffer.putBytes('12345'); }, // 5 bytes
        count: -2,
        expected: { write: 7, read: 0, remainingBytes: 7, remainingData: '12345' } // data length stays 5
      },
      {
        description: 'Undefined count results in NaN for write/read (length - undefined = NaN).',
        setup: () => { buffer.putBytes('abc'); },
        count: undefined,
        expected: { write: NaN, read: NaN, remainingBytes: NaN }
      }
    ];

    cases.forEach((tc) => {
      // Reset buffer for each case
      buffer.clear();
      tc.setup();

      // Perform truncation
      const ret = buffer.truncate(tc.count);

      // Verify chainability
      assert.strictEqual(ret, buffer, `${tc.description} – truncate should return the buffer`);

      // Verify write pointer
      if (Number.isNaN(tc.expected.write)) {
        assert.ok(Number.isNaN(buffer.write), `${tc.description} – write should be NaN`);
      } else {
        assert.strictEqual(buffer.write, tc.expected.write,
          `${tc.description} – expected write ${tc.expected.write}, got ${buffer.write}`);
      }

      // Verify read pointer
      if (Number.isNaN(tc.expected.read)) {
        assert.ok(Number.isNaN(buffer.read), `${tc.description} – read should be NaN`);
      } else {
        assert.strictEqual(buffer.read, tc.expected.read,
          `${tc.description} – expected read ${tc.expected.read}, got ${buffer.read}`);
      }

      // Verify remaining byte count (write - read)
      const remaining = buffer.write - buffer.read;
      if (Number.isNaN(tc.expected.remainingBytes)) {
        assert.ok(Number.isNaN(remaining), `${tc.description} – remainingBytes should be NaN`);
      } else {
        assert.strictEqual(remaining, tc.expected.remainingBytes,
          `${tc.description} – expected remainingBytes ${tc.expected.remainingBytes}, got ${remaining}`);
      }

      // If we have an expected data string, verify getBytes()
      if (tc.expected.remainingData !== undefined) {
        const data = buffer.getBytes();
        assert.strictEqual(data, tc.expected.remainingData,
          `${tc.description} – expected remaining data "${tc.expected.remainingData}", got "${data}"`);
      }
    });
  });

  it('should throw appropriate errors for invalid count values', function () {
    const errorCases = [
      {
        description: 'Symbol value cannot be converted to a number',
        count: Symbol('sym'),
        expectedError: TypeError
      },
      {
        description: 'BigInt cannot be mixed with Number',
        count: 5n,
        expectedError: TypeError
      },
      {
        description: 'Object with valueOf that throws propagates that error',
        count: {
          valueOf: () => { throw new Error('valueOf error'); }
        },
        expectedErrorMessage: 'valueOf error'
      },
      {
        description: 'Object with toString that throws propagates that error',
        count: {
          toString: () => { throw new Error('toString error'); }
        },
        expectedErrorMessage: 'toString error'
      }
    ];

    errorCases.forEach((tc) => {
      // Ensure buffer is in a known state
      buffer.clear();
      buffer.putBytes('test');

      // Wrap the call in a function for assert.throws
      const fn = () => buffer.truncate(tc.count);

      if (tc.expectedError) {
        assert.throws(fn, tc.expectedError, `${tc.description} – expected a TypeError`);
      } else if (tc.expectedErrorMessage) {
        assert.throws(fn, (err) => {
          return err instanceof Error && err.message === tc.expectedErrorMessage;
        }, `${tc.description} – expected error message "${tc.expectedErrorMessage}"`);
      }
    });
  });
});
