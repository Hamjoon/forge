const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.copy', function () {
  let original;

  // Create a fresh DataBuffer before each test
  beforeEach(function () {
    // start with a buffer containing the bytes 0x01, 0x02, 0x03, 0x04
    original = new node_forge.util.DataBuffer();
    original.putByte(0x01);
    original.putByte(0x02);
    original.putByte(0x03);
    original.putByte(0x04);
  });

  afterEach(function () {
    // clear references
    original = null;
  });

  it('should return a DataBuffer instance with identical contents', function () {
    const copy = original.copy();

    // same type
    assert(
      copy instanceof node_forge.util.DataBuffer,
      'copy should be an instance of DataBuffer'
    );

    // same length (write - read)
    assert.strictEqual(
      copy.length(),
      original.length(),
      'copy should have the same length as original'
    );

    // same bytes (read from start)
    const origBytes = original.getBytes(); // consumes original
    const copyBytes = copy.getBytes();

    // restore original for later checks
    original = new node_forge.util.DataBuffer();
    original.putBytes(origBytes);

    assert.strictEqual(
      copyBytes,
      origBytes,
      'copy should contain the same byte sequence as original'
    );
  });

  it('should copy the read/write offsets correctly', function () {
    // advance read pointer by reading two bytes
    const first = original.getByte(); // 0x01
    const second = original.getByte(); // 0x02
    assert.strictEqual(first, 0x01);
    assert.strictEqual(second, 0x02);
    // now read pointer is 2, write pointer is 4
    const copy = original.copy();

    // copy should have same read/write offsets
    assert.strictEqual(
      copy.read,
      original.read,
      'read offset should be copied'
    );
    assert.strictEqual(
      copy.write,
      original.write,
      'write offset should be copied'
    );

    // reading from copy should give remaining bytes 0x03, 0x04
    const remaining = copy.getBytes();
    assert.strictEqual(
      remaining,
      String.fromCharCode(0x03, 0x04)
    );
  });

  it('modifying the original after copy does not affect the copy', function () {
    const copy = original.copy();

    // modify original: add a new byte and consume one byte
    original.putByte(0xFF);
    original.getByte(); // consume first byte (0x01)

    // copy should still have the original four bytes untouched
    const copyBytes = copy.getBytes(); // consumes copy
    const expected = String.fromCharCode(0x01, 0x02, 0x03, 0x04);
    assert.strictEqual(
      copyBytes,
      expected,
      'copy must remain unchanged after original is mutated'
    );
  });

  it('copy of an empty buffer should also be empty', function () {
    const empty = new node_forge.util.DataBuffer();
    const copy = empty.copy();

    assert.strictEqual(
      copy.length(),
      0,
      'copy of empty buffer should have length 0'
    );
    assert.strictEqual(
      copy.getBytes(),
      '',
      'copy of empty buffer should return empty string'
    );
  });
});
