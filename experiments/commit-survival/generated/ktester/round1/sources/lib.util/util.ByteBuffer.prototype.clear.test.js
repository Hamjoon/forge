const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.clear', function () {
  /** Buffer instance used in each test */
  let buf;

  /** Runs once before the entire suite */
  before(function () {
    // No global setup required for this suite
  });

  /** Runs before each test case */
  beforeEach(function () {
    // Initialise a fresh ByteBuffer with some data for every test
    // Using a simple ASCII string – the underlying buffer stores it as binary.
    buf = new node_forge.util.ByteBuffer('forge');
  });

  /** Runs after each test case */
  afterEach(function () {
    // Release reference – helps garbage collection in long test runs
    buf = null;
  });

  /** Runs once after the entire suite */
  after(function () {
    // No teardown needed
  });

  it('should return the buffer instance (this)', function () {
    const ret = buf.clear();
    assert.strictEqual(ret, buf, 'clear() should return the same buffer instance');
  });

  it('should reset internal data and read pointer', function () {
    // Consume a byte so that read pointer is non‑zero
    const firstByte = buf.getByte(); // advances read to 1
    assert.strictEqual(firstByte, 'f'.charCodeAt(0));

    // Verify state before clear
    assert.notStrictEqual(buf.length(), 0, 'buffer should not be empty before clear');
    assert.notStrictEqual(buf.read, 0, 'read pointer should be > 0 before clear');

    // Perform clear
    buf.clear();

    // After clear the buffer must be empty and read pointer reset
    assert.strictEqual(buf.length(), 0, 'buffer length should be 0 after clear');
    assert.strictEqual(buf.read, 0, 'read pointer should be reset to 0 after clear');
    assert.strictEqual(buf.isEmpty(), true, 'isEmpty() should be true after clear');
    assert.strictEqual(buf.getBytes(), '', 'getBytes() should return empty string after clear');
  });

  it('should allow further writes after being cleared', function () {
    // Clear the buffer first
    buf.clear();

    // Write a single byte
    buf.putByte(0x41); // ASCII 'A'

    // Verify that the buffer now contains exactly one byte
    assert.strictEqual(buf.length(), 1, 'buffer should contain one byte after putByte');
    assert.strictEqual(buf.getByte(), 0x41, 'the stored byte should be 0x41');

    // After reading the only byte the buffer is empty
    assert.strictEqual(buf.isEmpty(), true, 'buffer should be empty after reading the only byte');
  });

  it('should clear the buffer when getBytes() is called without arguments', function () {
    // getBytes() without a count reads all remaining bytes and clears the buffer
    const all = buf.getBytes(); // should consume the whole buffer
    assert.strictEqual(all.length, 5, 'original buffer contains 5 bytes');
    // After the call the buffer must be empty
    assert.strictEqual(buf.length(), 0, 'buffer should be empty after getBytes()');
    assert.strictEqual(buf.read, 0, 'read pointer should be reset after getBytes()');
  });

  it('ByteStringBuffer.clear – empty buffer (fresh instance)', function () {
    // Create a brand‑new empty buffer (no data passed to constructor)
    const emptyBuf = new node_forge.util.ByteBuffer();
    const ret = emptyBuf.clear();

    // Post‑conditions
    assert.strictEqual(emptyBuf.data, '', 'data should be empty string');
    assert.strictEqual(emptyBuf.read, 0, 'read pointer should be 0');
    assert.strictEqual(emptyBuf.isEmpty(), true, 'buffer should report empty');
    assert.strictEqual(ret, emptyBuf, 'clear should return the same instance');
  });

  it('ByteStringBuffer.clear – after writes', function () {
    const writeBuf = new node_forge.util.ByteBuffer();
    writeBuf.putBytes('hello');
    const ret = writeBuf.clear();

    // Post‑conditions
    assert.strictEqual(writeBuf.data, '', 'data should be cleared');
    assert.strictEqual(writeBuf.read, 0, 'read pointer should be reset');
    assert.strictEqual(writeBuf.isEmpty(), true, 'buffer should be empty');
    assert.strictEqual(ret, writeBuf, 'clear should return the same instance');
  });

  it('ByteStringBuffer.clear – after partial reads', function () {
    const partialBuf = new node_forge.util.ByteBuffer('abcdef');
    // Advance read pointer by reading three bytes
    const read = partialBuf.getBytes(3);
    assert.strictEqual(read, 'abc', 'first three bytes should be read');
    const ret = partialBuf.clear();

    // Post‑conditions
    assert.strictEqual(partialBuf.data, '', 'data should be cleared');
    assert.strictEqual(partialBuf.read, 0, 'read pointer should be reset');
    assert.strictEqual(partialBuf.isEmpty(), true, 'buffer should be empty');
    assert.strictEqual(ret, partialBuf, 'clear should return the same instance');
  });

  it('ByteStringBuffer.clear – after truncate', function () {
    const truncBuf = new node_forge.util.ByteBuffer();
    truncBuf.putBytes('123456');
    truncBuf.truncate(2); // removes last two bytes, leaving '1234'
    const ret = truncBuf.clear();

    // Post‑conditions
    assert.strictEqual(truncBuf.data, '', 'data should be cleared');
    assert.strictEqual(truncBuf.read, 0, 'read pointer should be reset');
    assert.strictEqual(truncBuf.isEmpty(), true, 'buffer should be empty');
    assert.strictEqual(ret, truncBuf, 'clear should return the same instance');
  });

  it('ByteStringBuffer.clear – after compact', function () {
    const compBuf = new node_forge.util.ByteBuffer();
    compBuf.putBytes('xyz');
    compBuf.getByte(); // advance read pointer by one
    compBuf.compact(); // move unread data to start
    const ret = compBuf.clear();

    // Post‑conditions
    assert.strictEqual(compBuf.data, '', 'data should be cleared');
    assert.strictEqual(compBuf.read, 0, 'read pointer should be reset');
    assert.strictEqual(compBuf.isEmpty(), true, 'buffer should be empty');
    assert.strictEqual(ret, compBuf, 'clear should return the same instance');
  });

  it('ByteStringBuffer.clear – chainability and reuse', function () {
    const chainBuf = new node_forge.util.ByteBuffer();
    chainBuf.putBytes('foo');
    const ret = chainBuf.clear();

    // Ensure clear returned the same instance (chainable)
    assert.strictEqual(ret, chainBuf, 'clear should be chainable (return same instance)');

    // Write a new byte after clear and read it back
    chainBuf.putByte(0x41); // 'A'
    const first = chainBuf.getByte();

    assert.strictEqual(first, 0x41, 'first byte after reuse should be 0x41 (\'A\')');
    // After reading the only byte the read pointer points past the data (value 1)
    assert.strictEqual(chainBuf.read, 1, 'read pointer should be 1 after reading the only byte');
    assert.strictEqual(chainBuf.isEmpty(), true, 'buffer should be empty after reading the only byte');
  });

  it('ByteStringBuffer.clear – on a buffer copied from another', function () {
    const original = new node_forge.util.ByteBuffer('test');
    // Construct a second buffer from the first (copy constructor)
    const copy = new node_forge.util.ByteBuffer(original);
    const ret = copy.clear();

    // The copy should be cleared independently of the original
    assert.strictEqual(copy.data, '', 'copied buffer data should be empty after clear');
    assert.strictEqual(copy.read, 0, 'copied buffer read pointer should be 0 after clear');
    assert.strictEqual(copy.isEmpty(), true, 'copied buffer should report empty');
    assert.strictEqual(ret, copy, 'clear should return the same copied instance');

    // Ensure the original buffer remains untouched
    assert.strictEqual(original.data, 'test', 'original buffer data should stay unchanged');
    assert.strictEqual(original.read, 0, 'original buffer read pointer should remain 0');
  });

  it('ByteStringBuffer.clear – when buffer already empty but read pointer non‑zero', function () {
    const edgeBuf = new node_forge.util.ByteBuffer('abc');
    // Read exactly the number of bytes using a count – this advances read to end
    const all = edgeBuf.getBytes(3);
    assert.strictEqual(all, 'abc', 'all bytes should be read');
    // At this point length() === 0 but read === 3 (non‑zero)
    assert.strictEqual(edgeBuf.length(), 0, 'buffer length should be 0 after reading all bytes');
    assert.strictEqual(edgeBuf.read, 3, 'read pointer should be at 3');

    const ret = edgeBuf.clear();

    // After clear the internal state must be pristine
    assert.strictEqual(edgeBuf.data, '', 'data should be empty after clear');
    assert.strictEqual(edgeBuf.read, 0, 'read pointer should be reset to 0 after clear');
    assert.strictEqual(edgeBuf.isEmpty(), true, 'buffer should be empty after clear');
    assert.strictEqual(ret, edgeBuf, 'clear should return the same instance');
  });
});
