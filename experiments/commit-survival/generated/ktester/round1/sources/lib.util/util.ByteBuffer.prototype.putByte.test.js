const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putByte', function () {
  /** Buffer instance used in each test */
  let buf;

  /** Runs once before all tests */
  before(function () {
    // No global setup required for this suite
  });

  /** Runs before each individual test */
  beforeEach(function () {
    // Create a fresh ByteBuffer (alias for ByteStringBuffer)
    buf = new node_forge.util.ByteBuffer();
  });

  /** Runs after each individual test */
  afterEach(function () {
    // Ensure the buffer is cleared so no state leaks between tests
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  /** Runs once after all tests */
  after(function () {
    // No teardown needed
  });

  it('should put a single byte and allow it to be read back', function () {
    // ASCII 'A' = 0x41
    buf.putByte(0x41);
    // getByte should return the same value
    assert.strictEqual(buf.getByte(), 0x41);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should return the buffer itself to allow chaining', function () {
    const ret = buf.putByte(0x42); // ASCII 'B'
    assert.strictEqual(ret, buf, 'putByte should return the buffer instance');
    // Chaining another call should still work
    ret.putByte(0x43); // ASCII 'C'
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getByte(), 0x42);
    assert.strictEqual(buf.getByte(), 0x43);
  });

  it('should correctly handle multiple sequential putByte calls', function () {
    // Insert three distinct bytes
    buf.putByte(0x00).putByte(0x7F).putByte(0xFF);
    // Verify length reports 3 bytes
    assert.strictEqual(buf.length(), 3);
    // Verify each byte can be read in order
    assert.strictEqual(buf.getByte(), 0x00);
    assert.strictEqual(buf.getByte(), 0x7F);
    assert.strictEqual(buf.getByte(), 0xFF);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should store the correct binary string representation', function () {
    // putByte uses String.fromCharCode internally
    buf.putByte(0x41).putByte(0x42); // 'A' and 'B'
    // The underlying data string should be "AB"
    assert.strictEqual(buf.bytes(), 'AB');
    // Ensure getBytes (which clears) returns the same string
    assert.strictEqual(buf.getBytes(), 'AB');
    // After getBytes the buffer is cleared
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should throw TypeError when a Symbol is passed', function () {
    // Symbol cannot be converted to a number for String.fromCharCode
    assert.throws(
      function () {
        buf.putByte(Symbol('test'));
      },
      TypeError,
      'Expected TypeError when passing a Symbol'
    );
  });

  it('should propagate errors thrown during value coercion', function () {
    // Object with a valueOf that throws
    const badObj = {
      valueOf: function () {
        throw new Error('valueOf error');
      }
    };
    assert.throws(
      function () {
        buf.putByte(badObj);
      },
      function (err) {
        return err instanceof Error && err.message === 'valueOf error';
      },
      'Expected error with message "valueOf error" to be propagated'
    );
  });

  it('should throw TypeError when called with an incorrect this context', function () {
    // Extract the method and call it without binding to a buffer
    const unboundPutByte = buf.putByte;
    assert.throws(
      function () {
        // In non‑strict mode this will have `this` be the global object,
        // which lacks `putBytes`. In strict mode `this` would be undefined.
        unboundPutByte(123);
      },
      TypeError,
      'Expected TypeError because `this.putBytes` is not a function'
    );
  });
});
