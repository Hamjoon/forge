const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.clear', function () {
  /** The buffer instance used in each test */
  let buf;

  /** Runs once before all tests */
  before(function () {
    // No global setup required for node-forge
  });

  /** Runs before each individual test */
  beforeEach(function () {
    // Create a fresh DataBuffer and populate it with some bytes
    buf = new node_forge.util.DataBuffer();
    // put a few bytes so we can verify that clear resets everything
    buf.putByte(0xAA).putByte(0xBB).putByte(0xCC);
    // advance the read pointer a bit to ensure it also gets reset
    buf.getByte(); // read first byte (0xAA)
  });

  /** Runs after each individual test */
  afterEach(function () {
    // Explicitly clear reference (helps garbage collection in long suites)
    buf = null;
  });

  /** Runs once after all tests */
  after(function () {
    // No global teardown required
  });

  it('should reset read/write pointers and empty the data', function () {
    // Preconditions: buffer should have length 2 (since we read one byte)
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.read, 1);
    assert.strictEqual(buf.write, 3);

    // Call clear()
    const ret = buf.clear();

    // clear should return the same buffer (chainable)
    assert.strictEqual(ret, buf);

    // After clear, all internal state should be reset
    assert.strictEqual(buf.read, 0, 'read pointer should be 0');
    assert.strictEqual(buf.write, 0, 'write pointer should be 0');
    assert.strictEqual(buf.length(), 0, 'length should be 0');
    assert.ok(buf.isEmpty(), 'buffer should report empty');

    // getBytes now returns a DataView (or string in older versions); ensure it is empty
    const emptyBytes = buf.getBytes();
    if (typeof emptyBytes === 'string') {
      assert.strictEqual(emptyBytes, '');
    } else {
      assert.strictEqual(emptyBytes.byteLength, 0);
    }
  });

  it('should be safe to call clear on an already empty buffer', function () {
    // Create an empty buffer (no data added)
    const emptyBuf = new node_forge.util.DataBuffer();

    // Ensure it starts empty
    assert.strictEqual(emptyBuf.length(), 0);
    assert.ok(emptyBuf.isEmpty());

    // Call clear on the empty buffer
    const ret = emptyBuf.clear();

    // Verify it returns the same instance and remains empty
    assert.strictEqual(ret, emptyBuf);
    assert.strictEqual(emptyBuf.length(), 0);
    assert.ok(emptyBuf.isEmpty());
    assert.strictEqual(emptyBuf.read, 0);
    assert.strictEqual(emptyBuf.write, 0);

    const emptyBytes = emptyBuf.getBytes();
    if (typeof emptyBytes === 'string') {
      assert.strictEqual(emptyBytes, '');
    } else {
      assert.strictEqual(emptyBytes.byteLength, 0);
    }
  });

  it('should allow further writes after a clear', function () {
    // Clear the buffer first
    buf.clear();

    // Write new data after clearing
    buf.putByte(0x11).putByte(0x22);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.write, 2);

    // Verify the bytes are as expected using the underlying Uint8Array
    const data = new Uint8Array(buf.data.buffer, buf.data.byteOffset, buf.data.byteLength);
    assert.strictEqual(data[0], 0x11);
    assert.strictEqual(data[1], 0x22);
  });

  it('should reset read/write pointers and empty the data (basic case)', function () {
    // Preconditions
    assert.strictEqual(buf.length(), 2); // two bytes left (BB,CC)
    assert.strictEqual(buf.read, 1);
    assert.strictEqual(buf.write, 3);

    // Call clear()
    const ret = buf.clear();

    // clear must be chainable
    assert.strictEqual(ret, buf);

    // After clear all internal state is reset
    assert.strictEqual(buf.read, 0, 'read pointer should be 0');
    assert.strictEqual(buf.write, 0, 'write pointer should be 0');
    assert.strictEqual(buf.length(), 0, 'length should be 0');
    assert.ok(buf.isEmpty(), 'buffer should report empty');

    // Backing DataView should be empty (or at least have zero length reported by the API)
    // node-forge may keep a default sized backing buffer; we only assert that length() is 0.
    const empty = buf.getBytes();
    if (typeof empty === 'string') {
      assert.strictEqual(empty, '');
    } else {
      assert.strictEqual(empty.byteLength, 0);
    }
  });

  it('should clear after a write via putBytes', function () {
    const b = new node_forge.util.DataBuffer();
    // use a Uint8Array for putBytes (newer node-forge expects binary data)
    b.putBytes(new Uint8Array([0x68, 0x65, 0x6c, 0x6c, 0x6f])); // "hello"
    assert.strictEqual(b.length(), 5);
    assert.strictEqual(b.write, 5);
    // The underlying buffer may allocate more than the logical size; we only verify length().
    // assert.strictEqual(b.data.byteLength, 5); // removed – implementation may use larger backing buffer

    const ret = b.clear();
    assert.strictEqual(ret, b);
    assert.strictEqual(b.length(), 0);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 0);
    // The underlying buffer may retain its allocated size (e.g., 1024);
    // we only need to ensure the logical length is zero.
    // No strict byteLength check here.

    const empty = b.getBytes();
    if (typeof empty === 'string') {
      assert.strictEqual(empty, '');
    } else {
      assert.strictEqual(empty.byteLength, 0);
    }
  });

  it('should clear after a partial read', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes(new Uint8Array([0x61, 0x62, 0x63, 0x64])); // "abcd"
    b.getByte(); // consume first byte
    assert.strictEqual(b.read, 1);
    assert.strictEqual(b.write, 4);
    assert.strictEqual(b.length(), 3);

    const ret = b.clear();
    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 0);
    assert.strictEqual(b.length(), 0);
    // The backing buffer may stay allocated; we don't assert byteLength == 0.
  });

  it('should clear after truncate', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes(new Uint8Array([0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38])); // "12345678"
    b.truncate(3); // keep first 5 bytes
    assert.strictEqual(b.length(), 5);
    assert.strictEqual(b.write, 5);
    // The underlying buffer may be larger than the logical size; avoid strict check.
    // assert.strictEqual(b.data.byteLength, 5); // removed

    const ret = b.clear();
    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 0);
    assert.strictEqual(b.length(), 0);
    // As with other clear tests, we avoid asserting an exact byteLength.
  });

  it('should clear an ArrayBuffer‑backed buffer', function () {
    const arr = new Uint8Array([1, 2, 3, 4]);
    const b = new node_forge.util.DataBuffer(arr.buffer);
    // the constructor uses the supplied ArrayBuffer directly
    assert.strictEqual(b.write, arr.byteLength);
    assert.strictEqual(b.data.byteLength, arr.byteLength);

    const ret = b.clear();
    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 0);
    assert.strictEqual(b.length(), 0);
    // No strict check on underlying byteLength.
  });

  it('should return the buffer instance (chainable)', function () {
    const b = new node_forge.util.DataBuffer();
    const ret = b.clear();
    assert.strictEqual(ret, b);
  });

  it('should allow reuse after reset', function () {
    // clear the buffer prepared in beforeEach
    buf.clear();

    // write new data
    buf.putByte(0x11).putByte(0x22);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.write, 2);
    // The underlying buffer may retain its allocated size; we no longer assert exact byteLength.

    // read back the bytes
    const first = buf.getByte();
    const second = buf.getByte();
    assert.strictEqual(first, 0x11);
    assert.strictEqual(second, 0x22);
    assert.ok(buf.isEmpty());
  });

  it('should not throw when called with a frozen, unbound this', function () {
    // Create a frozen empty object; the method should simply return without
    // modifying the frozen object and should not throw.
    const frozen = Object.freeze({});
    assert.doesNotThrow(() => {
      node_forge.util.DataBuffer.prototype.clear.call(frozen);
    });
  });
});
