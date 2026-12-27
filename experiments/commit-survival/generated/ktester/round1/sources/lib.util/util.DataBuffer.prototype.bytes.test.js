const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('util.DataBuffer.prototype.bytes', function () {
  let buffer; // will hold a DataBuffer instance

  // Runs once before all tests
  before(function () {
    // No global setup needed for node-forge
  });

  // Runs before each test case
  beforeEach(function () {
    // Initialise a DataBuffer with known bytes [0x01, 0x02, 0x03, 0x04, 0x05]
    const initialBytes = Uint8Array.from([1, 2, 3, 4, 5]);
    buffer = new node_forge.util.DataBuffer(initialBytes);
  });

  // Runs after each test case
  afterEach(function () {
    // Clear reference to help GC
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No teardown required
  });

  it('should return all bytes when called without arguments', function () {
    const result = buffer.bytes(); // Uint8Array
    const expected = Uint8Array.from([1, 2, 3, 4, 5]);
    assert.deepStrictEqual(result, expected);
  });

  it('should return a slice of the requested length when count is provided', function () {
    const result = buffer.bytes(3);
    const expected = Uint8Array.from([1, 2, 3]);
    assert.deepStrictEqual(result, expected);
  });

  it('should not modify the read pointer when retrieving bytes', function () {
    // Advance the read pointer by reading one byte
    const firstByte = buffer.getByte();
    assert.strictEqual(firstByte, 1);

    // Now call bytes() without count – should return the remaining bytes
    const remaining = buffer.bytes();
    const expected = Uint8Array.from([2, 3, 4, 5]);
    assert.deepStrictEqual(remaining, expected);

    // Verify that the read pointer is still at position 1
    assert.strictEqual(buffer.read, 1);
  });

  it('should return only the available bytes when count exceeds remaining length', function () {
    // Move read pointer near the end
    buffer.getByte(); // read 1
    buffer.getByte(); // read 2
    // Now only three bytes left (3,4,5)
    const result = buffer.bytes(10); // request more than available
    const expected = Uint8Array.from([3, 4, 5]);
    assert.deepStrictEqual(result, expected);
  });

    it('DataBuffer.bytes - no count argument (undefined)', function () {
        const cases = [
          {
            input: [],
            expected: [65, 66, 67],
            description: "Buffer initialized with the ASCII string 'ABC' (bytes 65,66,67). The read pointer is at 0. Calling bytes() without a count should return a Uint8Array containing all remaining bytes."
          }
        ];
    
        cases.forEach(({expected, description}) => {
          const buf = abcBuffer(); // fresh buffer for each case
          const result = buf.bytes(); // no count
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
        });
      });

    it('DataBuffer.bytes - count provided', function () {
        const cases = [
          {
            input: [{ parameter: 'count', value: 2 }],
            expected: [65, 66],
            description: "Buffer contains 'ABC' and read=0. Providing count=2 should return exactly the first two bytes (65,66) without moving the read pointer."
          },
          {
            input: [{ parameter: 'count', value: 0 }],
            expected: [],
            description: "Providing count=0 should return an empty Uint8Array, regardless of the buffer contents."
          },
          {
            input: [{ parameter: 'count', value: 5 }],
            expected: [65, 66, 67],
            description: "Count larger than the number of remaining bytes. The method should clamp to the available bytes and return [65,66,67]."
          },
          {
            input: [{ parameter: 'count', value: -1 }],
            expected: [65, 66],
            description: "Negative count results in a negative end index for Uint8Array.slice. Slice(0, -1) returns all bytes except the last one, so the expected result is [65,66]. The read pointer must remain unchanged."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = abcBuffer();
          const count = input[0].value;
          const result = buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
          // ensure read pointer unchanged
          assert.strictEqual(buf.read, 0, 'read pointer should stay at 0');
        });
      });

    it('DataBuffer.bytes - after reading some bytes (read pointer > 0)', function () {
        const cases = [
          {
            input: [],
            expected: [66, 67],
            description: "Buffer initialized with the ASCII string 'ABC'. One byte is consumed beforehand via `getByte()`, moving the read pointer to 1. Calling `bytes()` without a count should return a Uint8Array of the remaining bytes `[66,67]` and must not alter the read pointer."
          },
          {
            input: [{ parameter: 'count', value: 1 }],
            expected: [66],
            description: "Same buffer as above (read pointer at 1). Providing `count=1` should return only the next byte `[66]` without moving the read pointer."
          },
          {
            input: [{ parameter: 'count', value: 5 }],
            expected: [66, 67],
            description: "Read pointer is 1 and the buffer only has two bytes left. Supplying a count larger than the remaining bytes should clamp and return `[66,67]`."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = abcBuffer();
          // advance read pointer by one byte
          buf.getByte(); // consumes 65
          const count = input.length ? input[0].value : undefined;
          const result = typeof count === 'undefined' ? buf.bytes() : buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
          // read pointer must stay at 1
          assert.strictEqual(buf.read, 1, 'read pointer should remain at 1');
        });
      });

    it('DataBuffer.bytes - empty buffer', function () {
        const cases = [
          {
            input: [],
            expected: [],
            description: "A newly created `DataBuffer` with no initial data. Calling `bytes()` (no count) should return an empty Uint8Array."
          },
          {
            input: [{ parameter: 'count', value: 3 }],
            expected: [],
            description: "Empty buffer with `count=3`. Since there are no bytes, the method must return an empty Uint8Array regardless of the count."
          },
          {
            input: [{ parameter: 'count', value: -2 }],
            expected: [],
            description: "Empty buffer with a negative count. Slice with a negative end on an empty view yields an empty Uint8Array."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = new forge.util.DataBuffer(); // empty
          const count = input.length ? input[0].value : undefined;
          const result = typeof count === 'undefined' ? buf.bytes() : buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
        });
      });

    it('DataBuffer.bytes - non‑integer count values', function () {
        const cases = [
          {
            input: [{ parameter: 'count', value: 2.7 }],
            expected: [65, 66],
            description: "Floating‑point count is coerced to an integer (`ToInteger`) by `Uint8Array.slice`. `2.7` becomes `2`, so the first two bytes are returned."
          },
          {
            input: [{ parameter: 'count', value: '2' }],
            expected: [65, 66],
            description: "String count is converted to number. `'2'` → `2`, thus the first two bytes are returned."
          },
          {
            input: [{ parameter: 'count', value: 'foo' }],
            expected: [],
            description: "Non‑numeric string converts to `NaN`. `Uint8Array.slice` treats `NaN` as `0` for the end index, resulting in an empty Uint8Array."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = abcBuffer();
          const count = input[0].value;
          const result = buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
        });
      });

    it('DataBuffer.bytes - negative count beyond buffer length', function () {
        const cases = [
          {
            input: [{ parameter: 'count', value: -5 }],
            expected: [],
            description: "Buffer contains three bytes `[65,66,67]`. A negative count of `-5` yields `slice(0, -5)`, which is equivalent to `slice(0, 0)` for a length of 3, thus an empty Uint8Array is returned."
          },
          {
            input: [{ parameter: 'count', value: -4 }],
            expected: [65],
            description: "`slice(0, -4)` on a 3‑byte buffer returns all bytes except the last four. Since only one byte fits, the result is `[65]`."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = abcBuffer();
          const count = input[0].value;
          const result = buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
        });
      });

    it('DataBuffer.bytes - buffer created from Uint8Array', function () {
        const cases = [
          {
            input: [],
            expected: [0, 255, 16, 32],
            description: "A `DataBuffer` is constructed from a `Uint8Array` `[0,255,16,32]`. Calling `bytes()` without a count should return a Uint8Array containing the same four bytes."
          },
          {
            input: [{ parameter: 'count', value: 2 }],
            expected: [0, 255],
            description: "Same Uint8Array‑backed buffer, `count=2` should return the first two bytes `[0,255]` without moving the read pointer."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = uint8Buffer([0, 255, 16, 32]);
          const count = input.length ? input[0].value : undefined;
          const result = typeof count === 'undefined' ? buf.bytes() : buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
        });
      });

    it('DataBuffer.bytes - read pointer unchanged after call', function () {
        const cases = [
          {
            input: [],
            expected: [65, 66, 67],
            description: "Buffer `ABC` with read pointer at 0. After invoking `bytes()` (no count), the returned Uint8Array is `[65,66,67]` and the internal `read` index must remain `0`. A subsequent `getByte()` should still return `65`."
          },
          {
            input: [{ parameter: 'count', value: 2 }],
            expected: [65, 66],
            description: "Same initial buffer. After `bytes(2)`, the read pointer must stay at `0`. A following `getByte()` should still yield `65`."
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const buf = abcBuffer();
          const count = input.length ? input[0].value : undefined;
          const result = typeof count === 'undefined' ? buf.bytes() : buf.bytes(count);
          assert.deepStrictEqual(
            result,
            Uint8Array.from(expected),
            description
          );
          // verify read pointer unchanged
          assert.strictEqual(buf.read, 0, 'read pointer should stay at 0');
          // verify next byte is still the first one
          assert.strictEqual(buf.getByte(), 65, 'first byte after bytes() should be 65');
        });
      });

    it('DataBuffer.bytes - internal data missing slice method', function () {
        const cases = [
          {
            input: [],
            expectedMessage: 'this.data.slice is not a function',
            description: "A DataBuffer is created normally, then its internal `data` property is manually set to `null`. Calling `bytes()` should throw a TypeError because `null` does not have a `slice` method."
          },
          {
            input: [{ parameter: 'count', value: 2 }],
            expectedMessage: 'this.data.slice is not a function',
            description: "Even when a count argument is supplied, if the internal `data` does not implement `slice` (e.g., replaced with `{}`), `bytes(2)` should still throw a TypeError."
          }
        ];
    
        cases.forEach(({input, expectedMessage, description}) => {
          const buf = abcBuffer();
          // corrupt the internal data
          buf.data = null; // `null` has no slice method
          const count = input.length ? input[0].value : undefined;
          const fn = () => {
            if (typeof count === 'undefined') {
              buf.bytes();
            } else {
              buf.bytes(count);
            }
          };
          assert.throws(
            fn,
            err => err instanceof TypeError && err.message.includes('slice') && err.message.includes('function'),
            description
          );
        });
      });

    it('DataBuffer.bytes - invalid count argument causing slice to throw', function () {
        const cases = [
          {
            input: [{ parameter: 'count', value: { toString: 'not a function' } }],
            description: "Passing a non‑primitive object as `count` that cannot be coerced to a number (e.g., an object without a proper `valueOf`/`toString`) will cause `ArrayBuffer.slice` (or the polyfilled `slice`) to throw a TypeError."
          },
          {
            input: [{ parameter: 'count', value: Symbol('s') }],
            description: "Supplying a Symbol as `count` results in a TypeError when the underlying `slice` operation attempts to convert the Symbol to a number."
          },
          {
            input: [{ parameter: 'count', value: null }],
            description: "Explicitly passing `null` as `count` leads to `slice(this.read, this.read + null)` which evaluates to `slice(this.read, this.read)`. Some environments may treat this as an error; we assert that a TypeError is thrown."
          }
        ];
    
        cases.forEach(({input, description}) => {
          const buf = abcBuffer();
          const count = input[0].value;
          assert.throws(
            () => buf.bytes(count),
            TypeError,
            description
          );
        });
      });
});
