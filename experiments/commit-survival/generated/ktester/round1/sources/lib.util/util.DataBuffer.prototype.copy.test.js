const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.copy', function () {
  let original;

  // Runs once before all tests
  before(function () {
    // No global setup needed
  });

  // Runs before each test case
  beforeEach(function () {
    // Use the public API to create a fresh buffer.
    // `forge.util.createBuffer()` returns a ByteStringBuffer which
    // implements the `copy` method we want to test.
    original = forge.util.createBuffer();
  });

  // Runs after each test case
  afterEach(function () {
    // Ensure we don't keep references that could affect other tests
    original = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should copy the remaining bytes and keep the same read pointer', function () {
    // Populate the buffer with three bytes
    original.putByte(0xAA).putByte(0xBB).putByte(0xCC);

    // Advance the read pointer by reading one byte
    const firstByte = original.getByte(); // consumes 0xAA
    assert.strictEqual(firstByte, 0xAA);
    assert.strictEqual(original.read, 1);
    assert.strictEqual(original.length(), 2); // two bytes left

    // Perform the copy
    const copy = original.copy();

    // The copy should have the same read pointer as the original
    assert.strictEqual(copy.read, original.read);

    // The copy should contain exactly the remaining bytes of the original
    const originalRemaining = original.bytes(); // binary string of [0xBB, 0xCC]
    const copyBytes = copy.bytes(); // binary string of the same data
    assert.strictEqual(copyBytes, originalRemaining);

    // Lengths should match
    assert.strictEqual(copy.length(), original.length());
  });

  it('modifying the copy should not affect the original buffer', function () {
    // Fill original buffer
    original.putBytes('hello'); // bytes: 0x68 0x65 0x6c 0x6c 0x6f

    const copy = original.copy();

    // Change the copy by appending a byte
    copy.putByte(0x21); // '!'

    // Original should remain unchanged
    const originalBytes = original.bytes(); // binary string 'hello'
    const expected = forge.util.createBuffer('hello').bytes();
    assert.strictEqual(originalBytes, expected);

    // Copy should now be longer
    assert.strictEqual(copy.length(), original.length() + 1);
  });

  it('copy of an empty buffer should also be empty', function () {
    // original is empty at this point
    const copy = original.copy();

    // Both buffers should report length 0
    assert.strictEqual(original.length(), 0);
    assert.strictEqual(copy.length(), 0);

    // bytes() should return empty string (node‑forge’s representation)
    assert.strictEqual(original.bytes(), '');
    assert.strictEqual(copy.bytes(), '');
  });

  it('should copy an empty buffer to another empty buffer', function () {
    // The original buffer is empty (no data has been put into it)
    assert.strictEqual(original.length(), 0);
    assert.strictEqual(original.read, 0);
    assert.strictEqual(original.write, 0);

    // Perform the copy
    const copy = original.copy();

    // The copy must be a distinct object
    assert.notStrictEqual(copy, original);

    // Verify internal pointers of the copy
    assert.strictEqual(copy.read, 0, 'copy.read should be 0');
    assert.strictEqual(copy.write, 0, 'copy.write should be 0');
    assert.strictEqual(copy.length(), 0, 'copy should have length 0');

    // The underlying byte view should be empty (empty string)
    assert.strictEqual(copy.bytes(), '');
  });

  it('should copy a buffer with data and a non‑zero read pointer', function () {
    // Populate the original buffer with known bytes
    original.putBytes('ABCD'); // bytes: 0x41 0x42 0x43 0x44

    // Consume the first byte to advance the read pointer
    const firstByte = original.getByte(); // should be 0x41 ('A')
    assert.strictEqual(firstByte, 0x41);
    assert.strictEqual(original.read, 1);
    assert.strictEqual(original.length(), 3); // three bytes remain

    // Copy the buffer
    const copy = original.copy();

    // The copy must be a new instance
    assert.notStrictEqual(copy, original);

    // The copy’s read pointer should match the original’s read pointer
    assert.strictEqual(copy.read, original.read, 'copy.read should match original.read');

    // The copy’s bytes (remaining) should be identical to the original’s bytes
    assert.strictEqual(copy.bytes(), original.bytes());

    // Ensure that the original’s state has not been altered by the copy operation
    assert.strictEqual(original.read, 1, 'original.read should remain unchanged');
    assert.strictEqual(original.length(), 3, 'original length should remain unchanged');
  });

  it('copy after compacting should still contain all original bytes', function () {
    // Put some data and advance the read pointer
    original.putBytes('123456');
    // Read two bytes to move the read pointer forward
    original.getByte();
    original.getByte();

    // Compact the original buffer (this removes the consumed bytes)
    original.compact();

    // At this point, original.read === 0 and write === 4 (bytes '3456')
    assert.strictEqual(original.read, 0);
    assert.strictEqual(original.length(), 4);

    // Copy the compacted buffer
    const copy = original.copy();

    // Verify copy is independent and contains the same remaining data
    assert.deepStrictEqual(copy.bytes(), original.bytes());
    assert.notStrictEqual(copy, original);
    assert.strictEqual(copy.read, original.read);
    assert.strictEqual(copy.length(), original.length());
  });
});
