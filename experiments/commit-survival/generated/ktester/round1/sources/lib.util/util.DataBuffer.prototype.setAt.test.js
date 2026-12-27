const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.setAt', function () {
  let buffer;

  // Runs before each test – create a fresh DataBuffer with known contents
  beforeEach(function () {
    // Initialise a DataBuffer with the ASCII bytes for "abcd"
    // `createBuffer` returns a DataBuffer instance; passing the string directly
    // ensures the internal byte array is correctly populated.
    buffer = forge.util.createBuffer('abcd', 'raw'); // [97,98,99,100]
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  it('should set the byte at the given index and return the buffer (chainable)', function () {
    // Set the second byte (index 1) to 0xFF
    const ret = buffer.setAt(1, 0xFF);

    // Verify that the method returns the same buffer instance for chaining
    assert.strictEqual(ret, buffer, 'setAt should return the buffer itself');

    // Verify the byte was changed
    const changedByte = buffer.at(1); // should be 255
    assert.strictEqual(changedByte, 0xFF, 'byte at index 1 should be 0xFF');

    // Verify other bytes remain unchanged
    assert.strictEqual(buffer.at(0), 0x61, 'byte at index 0 should still be "a" (0x61)');
    assert.strictEqual(buffer.at(2), 0x63, 'byte at index 2 should still be "c" (0x63)');
    assert.strictEqual(buffer.at(3), 0x64, 'byte at index 3 should still be "d" (0x64)');
  });

  it('should not be affected by the read pointer (relative indexing)', function () {
    // Advance the read pointer by reading two bytes
    const first = buffer.getByte(); // reads 'a'
    const second = buffer.getByte(); // reads 'b'
    assert.strictEqual(first, 0x61);
    assert.strictEqual(second, 0x62);

    // After reading two bytes the internal read offset is 2.
    // `setAt` works relative to the current read offset, so an index of 0
    // refers to the third byte (original index 2).
    buffer.setAt(0, 0x99);

    // The read pointer should still be at position 2
    assert.strictEqual(buffer.read, 2, 'read pointer should remain unchanged');

    // Verify that the byte at absolute index 2 (the third byte) is updated
    assert.strictEqual(buffer.at(2), 0x99, 'byte at absolute index 2 should be 0x99');

    // And that the byte at index 3 is still the original 'd'
    assert.strictEqual(buffer.at(3), 0x64, 'byte at index 3 should still be "d" (0x64)');
  });

  it('should ignore a negative index without throwing', function () {
    // Attempt to set a byte at a negative index – node-forge silently ignores it.
    // The buffer should remain unchanged.
    const original = buffer.at(0);
    buffer.setAt(-1, 0x00);
    assert.strictEqual(buffer.at(0), original, 'buffer should be unchanged for negative index');
  });

  it('should ignore an index that exceeds the current buffer length without throwing', function () {
    // Buffer length is 4; index 5 is out of bounds.
    // node-forge's implementation does not throw; it simply does nothing.
    const before = buffer.at(3);
    buffer.setAt(5, 0x00);
    assert.strictEqual(buffer.at(3), before, 'buffer should be unchanged for out‑of‑range index');
  });
});
