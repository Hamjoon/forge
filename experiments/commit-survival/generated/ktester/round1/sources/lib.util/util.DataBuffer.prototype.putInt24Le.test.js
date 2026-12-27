const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt24Le', function () {
  /** The buffer used in each test */
  let buffer;

  /** No global setup required */
  before(function () {});

  /** Create a fresh ByteStringBuffer before each test (the concrete class used by node-forge) */
  beforeEach(function () {
    // ByteStringBuffer implements the same API as DataBuffer (including putInt24Le)
    buffer = new node_forge.util.ByteStringBuffer();
  });

  /** Clear the buffer after each test (good practice, though not strictly needed) */
  afterEach(function () {
    if (buffer) {
      buffer.clear();
    }
  });

  /** No global teardown required */
  after(function () {});

  it('should write a 24‑bit integer in little‑endian order', function () {
    // 0x010203 => bytes [0x03, 0x02, 0x01] in little‑endian
    buffer.putInt24Le(0x010203);
    const bytes = buffer.getBytes(); // binary string

    assert.strictEqual(bytes.length, 3);
    assert.strictEqual(bytes.charCodeAt(0), 0x03);
    assert.strictEqual(bytes.charCodeAt(1), 0x02);
    assert.strictEqual(bytes.charCodeAt(2), 0x01);
  });

  it('should keep only the lower 24 bits of the supplied integer', function () {
    // 0xFFFFFFFF => lower 24 bits are 0xFFFFFF => bytes [0xFF, 0xFF, 0xFF]
    buffer.putInt24Le(0xFFFFFFFF);
    const bytes = buffer.getBytes();

    assert.strictEqual(bytes.length, 3);
    assert.strictEqual(bytes.charCodeAt(0), 0xFF);
    assert.strictEqual(bytes.charCodeAt(1), 0xFF);
    assert.strictEqual(bytes.charCodeAt(2), 0xFF);
  });

  it('should return the buffer instance to allow chaining', function () {
    const ret = buffer.putInt24Le(0x0A0B0C);
    assert.strictEqual(ret, buffer, 'Method should return the same buffer instance');

    // chain another operation to verify the returned object works
    ret.putByte(0xFF);
    const bytes = buffer.getBytes();

    // Expected bytes: 0x0C,0x0B,0x0A,0xFF
    assert.strictEqual(bytes.length, 4);
    assert.strictEqual(bytes.charCodeAt(0), 0x0C);
    assert.strictEqual(bytes.charCodeAt(1), 0x0B);
    assert.strictEqual(bytes.charCodeAt(2), 0x0A);
    assert.strictEqual(bytes.charCodeAt(3), 0xFF);
  });

  it('should throw a RangeError when write offset exceeds underlying buffer', function () {
    // Create a 2‑byte ArrayBuffer and force writeOffset to 5
    const tinyBuf = new Uint8Array([0x00, 0x01]).buffer;
    const badBuffer = new node_forge.util.DataBuffer(tinyBuf, { writeOffset: 5 });
    // The buffer length is 0 (write - read) so accommodate() will try to grow,
    // but we purposefully bypass growth by using a tiny initial buffer and
    // a write offset that is already beyond its capacity.
    assert.throws(() => {
      // This will attempt to write three bytes at offset 5 → out of bounds.
      badBuffer.putInt24Le(0x123456);
    }, err => {
      // Node's DataView throws a RangeError for out‑of‑bounds writes.
      return err instanceof RangeError;
    });
  });

  it('should propagate an error thrown from valueOf when i is an object', function () {
    const badObj = {
      valueOf() {
        throw new Error('valueOf error');
      }
    };
    assert.throws(() => {
      buffer.putInt24Le(badObj);
    }, err => err instanceof Error && err.message === 'valueOf error');
  });

  it('should throw a TypeError when i is a Symbol', function () {
    const sym = Symbol('sym');
    assert.throws(() => {
      buffer.putInt24Le(sym);
    }, err => err instanceof TypeError);
  });
});
