const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt16', function () {
  // the buffer instance used in each test
  let buf;

  // Runs once before all tests in this block
  before(function () {
    // No global initialization needed for node-forge
  });

  // Runs before each test – create a fresh buffer
  beforeEach(function () {
    // util.createBuffer returns a ByteBuffer (ByteStringBuffer)
    buf = node_forge.util.createBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No global teardown needed
  });

  it('should write a 16‑bit integer in big‑endian order', function () {
    // 0x1234 => bytes 0x12, 0x34
    buf.putInt16(0x1234);
    const bytes = buf.bytes(); // raw binary string
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes.charCodeAt(0), 0x12);
    assert.strictEqual(bytes.charCodeAt(1), 0x34);
  });

  it('should be chainable and allow multiple writes', function () {
    // Write two integers sequentially
    const ret = buf.putInt16(0xABCD).putInt16(0x0102);
    // The method should return the buffer itself
    assert.strictEqual(ret, buf);

    const bytes = buf.bytes();
    assert.strictEqual(bytes.length, 4);
    // Expected sequence: AB CD 01 02
    assert.strictEqual(bytes.charCodeAt(0), 0xAB);
    assert.strictEqual(bytes.charCodeAt(1), 0xCD);
    assert.strictEqual(bytes.charCodeAt(2), 0x01);
    assert.strictEqual(bytes.charCodeAt(3), 0x02);
  });

  it('should correctly handle negative numbers (two’s complement)', function () {
    // -1 => 0xFFFF
    buf.putInt16(-1);
    const bytes = buf.bytes();
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes.charCodeAt(0), 0xFF);
    assert.strictEqual(bytes.charCodeAt(1), 0xFF);
  });

  it('should be readable with getInt16 and preserve buffer state', function () {
    const value = 0x7F80; // arbitrary test value
    buf.putInt16(value);
    // getInt16 reads and advances the read pointer
    const readBack = buf.getInt16();
    assert.strictEqual(readBack, value);
    // After reading, buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

    it('should throw appropriate errors for invalid inputs', function () {
        const method = node_forge.util.ByteBuffer.prototype.putInt16;
    
        const testCases = [
          {
            description: "Bitwise operations on a Symbol should throw a TypeError",
            value: Symbol('s'),
            thisContext: undefined,
            expectedError: TypeError
          },
          {
            description: "Object whose valueOf throws should propagate that Error",
            value: {
              valueOf() {
                throw new Error('value error');
              }
            },
            thisContext: undefined,
            // match the message; using a RegExp works with assert.throws
            expectedError: /value error/
          },
          {
            description: "Using a BigInt as the argument causes a TypeError",
            value: 123n,
            thisContext: undefined,
            expectedError: TypeError
          },
          {
            description: "Calling with a null `this` context should throw TypeError",
            value: 0,
            thisContext: null,
            expectedError: TypeError
          }
        ];
    
        testCases.forEach(({description, value, thisContext, expectedError}) => {
          // Wrap the call in a function for assert.throws
          const fn = () => {
            if (thisContext !== undefined) {
              // Explicitly set `this` (null or any other object)
              method.call(thisContext, value);
            } else {
              // Normal invocation on a valid buffer instance
              buf.putInt16(value);
            }
          };
    
          // Use assert.throws with either a constructor or a RegExp matcher
          assert.throws(fn, expectedError, description);
        });
      });
});
