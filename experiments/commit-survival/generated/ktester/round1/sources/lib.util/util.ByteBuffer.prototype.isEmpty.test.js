const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.isEmpty', function () {
  let buffer;

  // Runs once before the first test in this block
  before(function () {
    // No global setup required
  });

  // Runs before each test in this block
  beforeEach(function () {
    // Create a fresh ByteBuffer instance for every test
    // ByteBuffer is an alias for ByteStringBuffer
    buffer = new node_forge.util.ByteBuffer();
  });

  // Runs after each test in this block
  afterEach(function () {
    // Explicitly release the reference (not strictly necessary)
    buffer = null;
  });

  // Runs once after the last test in this block
  after(function () {
    // No global teardown required
  });

  it('should report true for a newly created empty buffer', function () {
    assert.strictEqual(buffer.isEmpty(), true, 'New buffer should be empty');
  });

  it('should report false after adding a byte', function () {
    buffer.putByte(0x41); // add ASCII 'A'
    assert.strictEqual(buffer.isEmpty(), false, 'Buffer with data should not be empty');
  });

  it('should report true after clearing a non‑empty buffer', function () {
    buffer.putBytes('test');
    assert.strictEqual(buffer.isEmpty(), false, 'Buffer should not be empty after putting data');
    buffer.clear();
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer should be empty after clear()');
  });

  it('should remain empty when putBytes is called with an empty string', function () {
    buffer.putBytes('');
    assert.strictEqual(buffer.isEmpty(), true, 'Putting an empty string should not change emptiness');
  });

  it('should correctly handle multiple puts and reads', function () {
    buffer.putBytes('abc');
    assert.strictEqual(buffer.isEmpty(), false, 'Buffer should not be empty after putting "abc"');
    // Read one byte
    buffer.getByte();
    // Still has remaining bytes
    assert.strictEqual(buffer.isEmpty(), false, 'Buffer should not be empty after reading one byte');
    // Read remaining bytes
    buffer.getBytes(2);
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer should be empty after reading all bytes');
  });

    it('should report false for a buffer constructed with a non‑empty string', function () {
        const nonEmpty = new node_forge.util.ByteBuffer('ABC');
        assert.strictEqual(nonEmpty.isEmpty(), false,
          'Buffer with data should not be empty');
      });

    it('should report true after reading all bytes with getBytes()', function () {
        const b = new node_forge.util.ByteBuffer('XYZ');
        // getBytes() without a count consumes everything and clears the buffer
        b.getBytes();
        assert.strictEqual(b.isEmpty(), true,
          'Buffer should be empty after full read and clear');
      });

    it('should report false after a partial read', function () {
        const b = new node_forge.util.ByteBuffer('12345');
        b.getBytes(2); // consume two bytes, three remain
        assert.strictEqual(b.isEmpty(), false,
          'Buffer should not be empty after partial read');
      });

    it('should report true after clear() is called on a non‑empty buffer', function () {
        const b = new node_forge.util.ByteBuffer('data');
        b.clear();
        assert.strictEqual(b.isEmpty(), true,
          'Buffer should be empty after clear()');
      });

    it('should report true after truncate removes all bytes', function () {
        const b = new node_forge.util.ByteBuffer('hello');
        b.truncate(5); // remove exactly the number of bytes present
        assert.strictEqual(b.isEmpty(), true,
          'Buffer should be empty after truncating all bytes');
      });

    it('should report true after compact() on a fully consumed buffer', function () {
        const b = new node_forge.util.ByteBuffer('abc');
        // consume all three bytes via getByte()
        b.getByte();
        b.getByte();
        b.getByte();
        // now read pointer is at the end; compact should drop the consumed prefix
        b.compact();
        assert.strictEqual(b.isEmpty(), true,
          'Buffer should be empty after compacting a fully read buffer');
      });

    it('should report false when constructed from a Uint8Array view', function () {
        const view = new Uint8Array([0xAA, 0xBB]);
        const b = new node_forge.util.ByteBuffer(view);
        assert.strictEqual(b.isEmpty(), false,
          'Buffer created from Uint8Array should not be empty');
      });

    it('should report true for a copy whose source buffer has been fully read', function () {
        const src = new node_forge.util.ByteBuffer('test');
        src.getBytes(); // consume everything, src.read points to end
        const copy = new node_forge.util.ByteStringBuffer(src);
        assert.strictEqual(copy.isEmpty(), true,
          'Copy of fully consumed buffer should be empty');
      });

    it('should throw TypeError when called with `this` set to null', function () {
        assert.throws(
          () => node_forge.util.ByteStringBuffer.prototype.isEmpty.call(null),
          TypeError,
          'Calling isEmpty with null this should throw TypeError'
        );
      });

    it('should throw TypeError when called on an object without a length method', function () {
        assert.throws(
          () => node_forge.util.ByteStringBuffer.prototype.isEmpty.call({}),
          TypeError,
          'Calling isEmpty on plain object should throw TypeError'
        );
      });

    it('should throw TypeError when DataBuffer.isEmpty is called with `this` null', function () {
        assert.throws(
          () => node_forge.util.DataBuffer.prototype.isEmpty.call(null),
          TypeError,
          'Calling DataBuffer.isEmpty with null this should throw TypeError'
        );
      });

    it('should throw TypeError when DataBuffer.isEmpty is called on an object lacking length()', function () {
        assert.throws(
          () => node_forge.util.DataBuffer.prototype.isEmpty.call({}),
          TypeError,
          'Calling DataBuffer.isEmpty on plain object should throw TypeError'
        );
      });

    it('should report true for a newly created empty DataBuffer', function () {
        assert.strictEqual(buffer.isEmpty(), true,
          'New DataBuffer should be empty');
      });

    it('should report false after putting a byte', function () {
        buffer.putByte(0x41);
        assert.strictEqual(buffer.isEmpty(), false,
          'DataBuffer with data should not be empty');
      });

    it('should report true after clear() on a non‑empty DataBuffer', function () {
        buffer.putBytes('test');
        buffer.clear();
        assert.strictEqual(buffer.isEmpty(), true,
          'DataBuffer should be empty after clear()');
      });
});
