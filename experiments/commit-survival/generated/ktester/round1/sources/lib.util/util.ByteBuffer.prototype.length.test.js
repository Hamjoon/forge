const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a ByteBuffer (ByteStringBuffer) instance.
 * Accepts strings, Uint8Array, Buffer, or another ByteBuffer.
 * Mirrors the constructor behavior of node-forge's ByteBuffer.
 *
 * @param {string|Uint8Array|Buffer|object} [input] - initial data or source buffer.
 * @returns {object} ByteBuffer instance.
 */
function makeBuffer(input) {
  return new node_forge.util.ByteBuffer(input);
}

describe('util.ByteBuffer.prototype.length', function () {
  // No global setup needed for this suite
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should return 0 for a newly created empty buffer', function () {
    const buf = new node_forge.util.ByteBuffer();
    assert.strictEqual(buf.length(), 0);
  });

  it('should return the correct length when initialized with a string', function () {
    const buf = new node_forge.util.ByteBuffer('abcd');
    assert.strictEqual(buf.length(), 4);
  });

  it('should decrease length after reading a byte', function () {
    const buf = new node_forge.util.ByteBuffer('abcd');
    const first = buf.getByte(); // consumes one byte
    assert.strictEqual(first, 'a'.charCodeAt(0));
    assert.strictEqual(buf.length(), 3);
  });

  it('should increase length after putting additional bytes', function () {
    const buf = new node_forge.util.ByteBuffer('ab');
    buf.putBytes('cde');
    assert.strictEqual(buf.length(), 5);
  });

  it('should reset length to 0 after clear()', function () {
    const buf = new node_forge.util.ByteBuffer('hello');
    buf.clear();
    assert.strictEqual(buf.length(), 0);
  });

  it('should reflect the same length on a copy (including read pointer)', function () {
    const original = new node_forge.util.ByteBuffer('12345');
    original.getByte(); // read one byte, length becomes 4
    const copy = original.copy();
    assert.strictEqual(original.length(), 4);
    assert.strictEqual(copy.length(), 4);
    // ensure they are independent after further reads
    copy.getByte();
    assert.strictEqual(copy.length(), 3);
    assert.strictEqual(original.length(), 4);
  });

  it('should correctly report length for an ArrayBuffer input', function () {
    const arr = new Uint8Array([0x01, 0x02, 0x03]);
    const buf = new node_forge.util.ByteBuffer(arr);
    assert.strictEqual(buf.length(), 3);
    // read a byte and verify length updates
    buf.getByte();
    assert.strictEqual(buf.length(), 2);
  });

  it('ByteStringBuffer.length – freshly created empty buffer', function () {
    // description: A freshly‑created buffer with no initial data has `data=''`
    // and `read=0`; length should be 0.
    const buf = makeBuffer();
    assert.strictEqual(buf.length(), 0);
  });

  it('ByteStringBuffer.length – with initial string', function () {
    // description: Create a ByteStringBuffer with the binary string "ABCD"
    // (4 characters). No reads have occurred, so length() should return 4.
    const buf = makeBuffer('ABCD');
    assert.strictEqual(buf.length(), 4);
  });

  it('ByteStringBuffer.length – with Uint8Array backing', function () {
    // description: Create a ByteStringBuffer from a Uint8Array containing
    // [0x01,0x02,0x03]. The constructor converts the array to a binary
    // string of length 3, therefore length() returns 3.
    const arr = new Uint8Array([0x01, 0x02, 0x03]);
    const buf = makeBuffer(arr);
    assert.strictEqual(buf.length(), 3);
  });

  it('ByteStringBuffer.length – with copied buffer', function () {
    // description: Create a source ByteStringBuffer with "hello" and call
    // getByte() twice (advancing read to 2). Then construct a new
    // ByteStringBuffer from the source. The new buffer copies both `data`
    // and `read`, leaving 3 unread bytes, so length() returns 3.
    const src = makeBuffer('hello');
    src.getByte(); // read 1
    src.getByte(); // read 2, now 3 bytes left
    const copy = makeBuffer(src); // copy constructor
    assert.strictEqual(copy.length(), 3);
    // Ensure original is unchanged
    assert.strictEqual(src.length(), 3);
  });

  it('ByteStringBuffer.length – after putBytes', function () {
    // description: Start with an empty ByteStringBuffer, call
    // putBytes("XYZ"). The buffer now contains three bytes; length() should be 3.
    const buf = makeBuffer();
    buf.putBytes('XYZ');
    assert.strictEqual(buf.length(), 3);
  });

  it('ByteStringBuffer.length – after putByte', function () {
    // description: Start with an empty ByteStringBuffer, call
    // putByte(0x41) (character 'A'). One byte has been added, so length() returns 1.
    const buf = makeBuffer();
    buf.putByte(0x41);
    assert.strictEqual(buf.length(), 1);
  });

  it('ByteStringBuffer.length – after reads', function () {
    // description: Create a ByteStringBuffer with "12345" (5 bytes). Call
    // getByte() twice, advancing the read pointer to 2. The remaining unread
    // bytes are 3, therefore length() returns 3.
    const buf = makeBuffer('12345');
    buf.getByte();
    buf.getByte();
    assert.strictEqual(buf.length(), 3);
  });

  it('ByteStringBuffer.length – after truncate', function () {
    // description: Create a ByteStringBuffer with "abcdef" (6 bytes). Call
    // truncate(2) which removes the last two bytes. The buffer now holds 4 bytes,
    // and read is still 0, so length() returns 4.
    const buf = makeBuffer('abcdef');
    buf.truncate(2);
    assert.strictEqual(buf.length(), 4);
  });

  it('ByteStringBuffer.length – after compact', function () {
    // description: Create a ByteStringBuffer with "test" (4 bytes). Call
    // getBytes(2) to consume the first two bytes (read becomes 2). Then call
    // compact(), which discards the consumed bytes and resets read to 0.
    // The buffer now contains the remaining 2 bytes, so length() returns 2.
    const buf = makeBuffer('test');
    buf.getBytes(2); // consumes first two bytes
    buf.compact();
    assert.strictEqual(buf.length(), 2);
  });

  it('ByteStringBuffer.length – after clear', function () {
    // description: Create a ByteStringBuffer with any data (e.g., "data").
    // Call clear() which empties `data` and resets `read`. Length should be 0.
    const buf = makeBuffer('data');
    buf.clear();
    assert.strictEqual(buf.length(), 0);
  });

  it('ByteStringBuffer.length – with Node Buffer backing', function () {
    // description: In a Node.js environment, create a ByteStringBuffer from a
    // native Buffer containing [0x10, 0x20]. The constructor converts the Buffer
    // to a binary string of length 2, so length() returns 2.
    const native = Buffer.from([0x10, 0x20]);
    const buf = makeBuffer(native);
    assert.strictEqual(buf.length(), 2);
  });

  it('ByteStringBuffer.length – exception handling on invalid object', function () {
    // description: Calling length() on a plain object that lacks a `data` property
    // should throw a TypeError because the implementation tries to read
    // `this.data.length`.
    const bogus = { read: 0 };
    assert.throws(() => {
      // deliberately call the prototype method with a wrong `this`
      node_forge.util.ByteBuffer.prototype.length.call(bogus);
    }, TypeError);
  });

  it('ByteStringBuffer.length – copy reflects same length and independence', function () {
    // Create a buffer, read one byte, copy it, then ensure both have same length.
    const original = makeBuffer('12345');
    original.getByte(); // length now 4
    const copy = original.copy();
    assert.strictEqual(original.length(), 4);
    assert.strictEqual(copy.length(), 4);
    // Further reads on copy should not affect original.
    copy.getByte();
    assert.strictEqual(copy.length(), 3);
    assert.strictEqual(original.length(), 4);
  });

  it('ByteStringBuffer.length – after reading all bytes', function () {
    const buf = makeBuffer('ABCD');
    // getBytes() without count consumes all and clears the buffer
    const all = buf.getBytes();
    assert.strictEqual(all, 'ABCD');
    assert.strictEqual(buf.length(), 0);
  });
});
