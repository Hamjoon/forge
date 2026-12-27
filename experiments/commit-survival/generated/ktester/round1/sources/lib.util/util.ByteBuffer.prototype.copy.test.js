const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.copy', function () {
  let original;
  let copy;

  // Helper used in several tests
  function assertCopyMatches(source) {
    // The copy should be a ByteBuffer instance
    assert(copy instanceof node_forge.util.ByteBuffer);
    // Underlying data must be identical (including any modifications)
    assert.strictEqual(copy.getBytes(), source.getBytes());
    // Read offset must be the same
    assert.strictEqual(copy.read, source.read);
  }

  // Runs once before all tests
  before(function () {
    // No global setup needed for this suite
  });

  // Runs before each test case
  beforeEach(function () {
    // Create a fresh buffer for each test
    // The string 'ABCD' will be stored as binary bytes (one byte per char)
    original = new node_forge.util.ByteBuffer('ABCD');
  });

  // Runs after each test case
  afterEach(function () {
    // Release references – helps the garbage collector in long test runs
    original = null;
    copy = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should create an exact copy of a fresh buffer', function () {
    copy = original.copy();

    // The copy should be a ByteBuffer instance
    assert(copy instanceof node_forge.util.ByteBuffer);

    // Data should be identical
    assert.strictEqual(copy.getBytes(), original.getBytes());

    // Read pointer should start at the same position (0)
    assert.strictEqual(copy.read, original.read);
  });

  it('should preserve the read offset at the time of copying', function () {
    // Advance the original buffer by reading two bytes
    const firstByte = original.getByte();   // 'A' (65)
    const secondByte = original.getByte();  // 'B' (66)

    // At this point original.read === 2
    assert.strictEqual(original.read, 2);
    assert.strictEqual(firstByte, 65);
    assert.strictEqual(secondByte, 66);

    // Create the copy – it should capture read === 2
    copy = original.copy();
    assert.strictEqual(copy.read, 2);

    // Continue reading from the original
    const thirdByteOriginal = original.getByte(); // 'C' (67)
    assert.strictEqual(thirdByteOriginal, 67);
    assert.strictEqual(original.read, 3);

    // The copy's read offset should remain at 2, so its next byte is still 'C'
    const thirdByteCopy = copy.getByte();
    assert.strictEqual(thirdByteCopy, 67);
    assert.strictEqual(copy.read, 3);
  });

  it('modifying the copy must not affect the original buffer', function () {
    // Advance original read pointer a bit
    original.getByte(); // read 'A', read === 1

    // Make a copy
    copy = original.copy();

    // Modify the copy's data
    copy.putByte(0xFF); // append 0xFF
    // setAt works relative to the current read offset, so this changes the
    // byte at position 1 (the original 'B') to 0x00
    copy.setAt(0, 0x00);

    // Original buffer should remain unchanged
    const originalBytes = original.getBytes(); // reads remaining bytes from original
    // original originally contained 'ABCD', we already read 'A', so remaining is 'BCD'
    assert.strictEqual(originalBytes, 'BCD');

    // Copy should reflect the modifications
    // Reset read pointer to start for easier inspection
    copy.read = 0;
    const copyBytes = copy.getBytes(); // reads all bytes from copy
    // Expected: first byte 'A', second byte changed to 0x00, then 'CD', then appended 0xFF
    const expectedCopy = 'A' + String.fromCharCode(0x00) + 'CD' + String.fromCharCode(0xFF);
    assert.strictEqual(copyBytes, expectedCopy);
  });

  it('should copy an empty buffer correctly', function () {
    // Create an empty buffer
    original = new node_forge.util.ByteBuffer();

    // Perform the copy
    copy = original.copy();

    // Verify copy properties
    assertCopyMatches(original);
    // Empty buffer should have no data and read offset 0
    assert.strictEqual(copy.getBytes(), '');
    assert.strictEqual(copy.read, 0);
  });

  it('should copy a non‑empty buffer correctly', function () {
    // Initialise with the string 'ABC'
    original = new node_forge.util.ByteBuffer('ABC');

    copy = original.copy();

    assertCopyMatches(original);
    // The underlying data should be exactly 'ABC'
    assert.strictEqual(copy.getBytes(), 'ABC');
    assert.strictEqual(copy.read, 0);
  });

  it('should preserve the read offset when copying', function () {
    // Initialise with 'HelloWorld' and read five bytes
    original = new node_forge.util.ByteBuffer('HelloWorld');
    const prefix = original.getBytes(5); // reads 'Hello'
    assert.strictEqual(prefix, 'Hello');
    assert.strictEqual(original.read, 5);

    copy = original.copy();

    // The copy must have the same read offset
    assert.strictEqual(copy.read, 5);
    // The remaining bytes should be identical
    assert.strictEqual(copy.getBytes(), 'World');
  });

  it('must be independent after mutating the original', function () {
    // Initialise with 'ABC' and read one byte to move the pointer
    original = new node_forge.util.ByteBuffer('ABC');
    original.getByte(); // read 'A', read === 1

    // Create a copy
    copy = original.copy();

    // Mutate the original: append 0x58 ('X') and overwrite first byte with 0x00
    // setAt works relative to the current read offset (1), so it changes 'B' to 0x00
    original.putByte(0x58); // now data is 'ABCX'
    original.setAt(0, 0x00); // changes byte at position read (1) -> 'B' becomes 0x00

    // Verify original reflects the mutation
    const originalRemaining = original.getBytes(); // reads from current read (1)
    // Expected remaining: '\x00CX' (since 'B' turned into 0x00)
    const expectedOriginal = String.fromCharCode(0x00) + 'CX';
    assert.strictEqual(originalRemaining, expectedOriginal);

    // Verify the copy is untouched
    copy.read = 0; // reset read for easier comparison
    const copyBytes = copy.getBytes();
    const expectedCopy = 'ABC';
    assert.strictEqual(copyBytes, expectedCopy);
  });

  it('should copy correctly when the source is created from a Uint8Array', function () {
    // Create a Uint8Array and a buffer from it
    const arr = new Uint8Array([0x01, 0x02, 0x03]);
    original = node_forge.util.createBuffer(arr); // ByteBuffer with binary string

    copy = original.copy();

    assertCopyMatches(original);
    // Verify each byte value
    const bytes = copy.getBytes();
    assert.strictEqual(bytes.charCodeAt(0), 0x01);
    assert.strictEqual(bytes.charCodeAt(1), 0x02);
    assert.strictEqual(bytes.charCodeAt(2), 0x03);
    assert.strictEqual(bytes.length, 3);
  });

  it('should preserve state when copying a copy', function () {
    // Initialise with 'data' and read two bytes
    original = new node_forge.util.ByteBuffer('data');
    original.getBytes(2); // read 'da', read === 2

    // First copy
    const firstCopy = original.copy();

    // Second copy from the first copy
    copy = firstCopy.copy();

    // Both copies should have read offset 2 and the same remaining data
    assert.strictEqual(copy.read, 2);
    assert.strictEqual(firstCopy.read, 2);
    assert.strictEqual(copy.getBytes(), 'ta');
    assert.strictEqual(firstCopy.getBytes(), 'ta');
    // Ensure they are distinct objects
    assert.notStrictEqual(copy, firstCopy);
    assert.notStrictEqual(copy, original);
  });
});
