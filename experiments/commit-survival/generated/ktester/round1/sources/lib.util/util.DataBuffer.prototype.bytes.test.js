const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.bytes', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup needed for this suite
  });

  // Runs before each test – create a fresh DataBuffer with known contents
  beforeEach(function () {
    // Initialise the buffer with the ASCII string "HelloWorld"
    // Each character is one byte (binary encoding)
    buffer = new node_forge.util.DataBuffer('HelloWorld');
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should return all bytes as a Uint8Array when count is undefined', function () {
    const result = buffer.bytes(); // no count argument
    // Expect a Uint8Array of length 10 (the length of "HelloWorld")
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.strictEqual(result.length, 10);
    // Verify the content matches the original string
    const expected = Uint8Array.from(
      Array.from('HelloWorld').map(ch => ch.charCodeAt(0))
    );
    assert.deepStrictEqual(result, expected);
  });

  it('should return a slice of the requested length when count is provided', function () {
    const result = buffer.bytes(5); // first 5 bytes: "Hello"
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 5);
    const expected = Uint8Array.from(
      Array.from('Hello').map(ch => ch.charCodeAt(0))
    );
    assert.deepStrictEqual(result, expected);
  });

  it('should not modify the read pointer', function () {
    const initialRead = buffer.read;
    // Call bytes with and without count
    buffer.bytes();
    buffer.bytes(3);
    // The read pointer should remain unchanged
    assert.strictEqual(buffer.read, initialRead);
  });

  it('should return remaining bytes after the read pointer has advanced', function () {
    // Advance the read pointer by reading two bytes
    const firstByte = buffer.getByte(); // 'H'
    const secondByte = buffer.getByte(); // 'e'
    assert.strictEqual(firstByte, 'H'.charCodeAt(0));
    assert.strictEqual(secondByte, 'e'.charCodeAt(0));

    // Now bytes() should return from the third character onward
    const result = buffer.bytes();
    assert.ok(result instanceof Uint8Array);
    const expectedString = 'lloWorld'; // original string without first two chars
    const expected = Uint8Array.from(
      Array.from(expectedString).map(ch => ch.charCodeAt(0))
    );
    assert.deepStrictEqual(result, expected);
    // Ensure the read pointer is still after the two bytes we consumed
    assert.strictEqual(buffer.read, 2);
  });

  it('should return an empty Uint8Array when count is zero', function () {
    const result = buffer.bytes(0);
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 0);
  });

  it('should not throw when count exceeds remaining bytes and return only available bytes', function () {
    // Advance read pointer near the end
    buffer.read = 8; // only two bytes left ("ld")
    const result = buffer.bytes(10); // request more than available
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 2);
    const expected = Uint8Array.from([ 'l'.charCodeAt(0), 'd'.charCodeAt(0) ]);
    assert.deepStrictEqual(result, expected);
  });
});
