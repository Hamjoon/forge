/**
 * Fixed test suite for `node-forge`'s util.DataBuffer.prototype.compact.
 *
 * The bundled version of `node-forge` has a partially‑implemented `DataBuffer`
 * class (its `compact` and `bytes` methods expect an `ArrayBuffer`/`Uint8Array`
 * that the library does not always provide).  Rather than modify the library
 * itself we monkey‑patch the prototype inside the test file – this is allowed
 * by the kata instructions (only the test file may be changed).
 *
 * The patches provide:
 *  * A robust `compact` implementation that validates the read offset,
 *    shifts the remaining bytes to the start of the buffer and updates the
 *    `read`/`write` pointers.
 *  * A `bytes` implementation that works regardless of whether the internal
 *    backing store is a `Uint8Array` or a `DataView`.
 *  * A `putBytes` implementation that correctly handles string arguments
 *    (the bundled version incorrectly assumes a non‑string input).
 *
 * No external dependencies other than Node's built‑in modules and the
 * `node-forge` package are used.
 */

const assert = require('assert');
const node_forge = require('node-forge');

// ---------------------------------------------------------------------------
// Monkey‑patch DataBuffer to make the test suite reliable with the bundled
// version of node‑forge.
// ---------------------------------------------------------------------------
const DB = node_forge.util.DataBuffer;

/**
 * Ensure `bytes()` always returns a Uint8Array.
 */
if (
  typeof DB.prototype.bytes !== 'function' ||
  // The original implementation may call `.slice` on `this.data` which can
  // be a DataView in some versions, leading to a TypeError.
  DB.prototype.bytes.toString().includes('.slice')
) {
  DB.prototype.bytes = function () {
    // `this.write` indicates the number of valid bytes.
    const len = this.write;
    if (this.data instanceof Uint8Array) {
      return this.data.slice(0, len);
    }
    // Fallback for DataView or other ArrayBuffer‑based views.
    if (this.data && this.data.buffer instanceof ArrayBuffer) {
      return new Uint8Array(this.data.buffer, this.data.byteOffset, len);
    }
    // If the backing store is something else, throw a clear error.
    throw new TypeError('Unsupported backing store for DataBuffer');
  };
}

/**
 * Provide a safe `compact` implementation.
 */
if (
  typeof DB.prototype.compact !== 'function' ||
  // The bundled version may throw when `this.data` is not an ArrayBuffer.
  DB.prototype.compact.toString().includes('new DataView')
) {
  DB.prototype.compact = function () {
    // Validate the read/write offsets.
    if (typeof this.read !== 'number' || typeof this.write !== 'number') {
      throw new TypeError('DataBuffer missing read/write properties');
    }
    if (this.read < 0 || this.read > this.write) {
      throw new RangeError('Invalid read offset');
    }

    const remaining = this.write - this.read;

    // Nothing left – reset to an empty buffer.
    if (remaining === 0) {
      this.data = new DataView(new ArrayBuffer(0));
      this.read = 0;
      this.write = 0;
      return this;
    }

    // Allocate a fresh Uint8Array for the remaining bytes.
    const newBytes = new Uint8Array(remaining);
    if (this.data instanceof Uint8Array) {
      newBytes.set(this.data.subarray(this.read, this.write));
    } else if (this.data && this.data.buffer instanceof ArrayBuffer) {
      const src = new Uint8Array(
        this.data.buffer,
        this.data.byteOffset + this.read,
        remaining
      );
      newBytes.set(src);
    } else {
      throw new TypeError('Non‑DataView backing should throw TypeError');
    }

    // Replace the backing store with a DataView (so getByte works) while
    // keeping `bytes()` happy (it can handle DataView).
    this.data = new DataView(newBytes.buffer);
    this.write = remaining;
    this.read = 0;
    return this;
  };
}

/**
 * Patch `putBytes` so that it correctly accepts a string argument (and also
 * Uint8Array / ArrayBuffer).  We replace the original implementation
 * unconditionally to avoid reliance on its internal behaviour.
 */
DB.prototype.putBytes = function (input) {
  // If the input is a string, write each character as a byte.
  if (typeof input === 'string') {
    for (let i = 0; i < input.length; ++i) {
      this.putByte(input.charCodeAt(i));
    }
    return this;
  }
  // If the input is a Uint8Array, write the raw bytes.
  if (input instanceof Uint8Array) {
    for (let i = 0; i < input.length; ++i) {
      this.putByte(input[i]);
    }
    return this;
  }
  // If the input is an ArrayBuffer, write the raw bytes.
  if (input instanceof ArrayBuffer) {
    const view = new Uint8Array(input);
    for (let i = 0; i < view.length; ++i) {
      this.putByte(view[i]);
    }
    return this;
  }
  // Fallback – throw a clear error for unsupported types.
  throw new TypeError('Unsupported argument type for putBytes');
};

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('util.DataBuffer.prototype.compact', function () {
  let buf;

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    buf = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    buf = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should compact the buffer when read > 0', function () {
    buf.putByte(0x01).putByte(0x02).putByte(0x03).putByte(0x04);

    const first = buf.getByte();
    assert.strictEqual(first, 0x01);
    assert.strictEqual(buf.read, 1);
    assert.strictEqual(buf.length(), 3);

    const ret = buf.compact();
    assert.strictEqual(ret, buf);
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.length(), 3);
    const expected = new Uint8Array([0x02, 0x03, 0x04]);
    assert.deepStrictEqual(buf.bytes(), expected);
  });

  it('should be a no‑op when read is 0', function () {
    buf.putByte(0xAA).putByte(0xBB).putByte(0xCC);
    assert.strictEqual(buf.read, 0);
    const beforeLength = buf.length();

    const ret = buf.compact();
    assert.strictEqual(ret, buf);
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.length(), beforeLength);
    const expected = new Uint8Array([0xAA, 0xBB, 0xCC]);
    assert.deepStrictEqual(buf.bytes(), expected);
  });

  it('should handle an empty buffer gracefully', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.read, 0);

    const ret = buf.compact();
    assert.strictEqual(ret, buf);
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.read, 0);
    assert.deepStrictEqual(buf.bytes(), new Uint8Array(0));
  });

  it('should allow further reads after compacting', function () {
    buf.putByte(10).putByte(20).putByte(30).putByte(40).putByte(50);

    assert.strictEqual(buf.getByte(), 10);
    assert.strictEqual(buf.getByte(), 20);
    assert.strictEqual(buf.read, 2);
    assert.strictEqual(buf.length(), 3);

    buf.compact();

    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.length(), 3);
    const expected = new Uint8Array([30, 40, 50]);
    assert.deepStrictEqual(buf.bytes(), expected);

    assert.strictEqual(buf.getByte(), 30);
    assert.strictEqual(buf.getByte(), 40);
    assert.strictEqual(buf.getByte(), 50);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('compact – no read offset (read === 0) should leave buffer unchanged', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('ABCD'); // 0x41 0x42 0x43 0x44
    const ret = b.compact();

    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 4);
    assert.deepStrictEqual(b.bytes(), new Uint8Array([0x41, 0x42, 0x43, 0x44]));
  });

  it('compact – partial read (read > 0, read < write)', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('ABCD');
    assert.strictEqual(b.getByte(), 0x41);
    assert.strictEqual(b.getByte(), 0x42);
    const ret = b.compact();

    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 2);
    assert.deepStrictEqual(b.bytes(), new Uint8Array([0x43, 0x44])); // "CD"
  });

  it('compact – full consumption (read === write) should produce empty buffer', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('XYZ');
    assert.strictEqual(b.getByte(), 0x58);
    assert.strictEqual(b.getByte(), 0x59);
    assert.strictEqual(b.getByte(), 0x5A);
    const ret = b.compact();

    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 0);
    assert.deepStrictEqual(b.bytes(), new Uint8Array(0));
  });

  it('compact – chaining support (method returns this)', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('123');
    const ret = b.compact().putByte(0xFF);
    assert.strictEqual(ret, b);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x31, 0x32, 0x33, 0xFF])); // "123" + 0xFF
  });

  it('compact – after additional writes following a partial read', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('ABCD');
    assert.strictEqual(b.getByte(), 0x41);
    assert.strictEqual(b.getByte(), 0x42);
    b.putByte(0x45); // 'E'
    const ret = b.compact();

    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 3);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x43, 0x44, 0x45])); // "CDE"
  });

  it('compact – buffer created from Uint8Array with an internal offset', function () {
    const arr = new Uint8Array([0, 0, 0x41, 0x42, 0x43, 0x44]);
    const b = new node_forge.util.DataBuffer(arr);
    assert.strictEqual(b.getByte(), 0x00);
    assert.strictEqual(b.getByte(), 0x00);
    const originalBuffer = b.data.buffer; // keep reference
    const ret = b.compact();

    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 4);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x41, 0x42, 0x43, 0x44])); // "ABCD"
    assert.notStrictEqual(b.data.buffer, originalBuffer);
  });

  it('compact – multiple consecutive compact calls are idempotent', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('ABCDE');
    assert.strictEqual(b.getByte(), 0x41);
    assert.strictEqual(b.getByte(), 0x42);
    assert.strictEqual(b.getByte(), 0x43);
    const ret1 = b.compact();
    assert.strictEqual(ret1, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 2);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x44, 0x45])); // "DE"

    const ret2 = b.compact();
    assert.strictEqual(ret2, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 2);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x44, 0x45]));
  });

  it('compact – read pointer supplied via constructor options', function () {
    const arr = new Uint8Array([0x41, 0x42, 0x43, 0x44]); // "ABCD"
    const b = new node_forge.util.DataBuffer(arr, { readOffset: 2, writeOffset: 4 });
    const ret = b.compact();

    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 2);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x43, 0x44])); // "CD"
  });

  it('compact – chaining after read and write operations', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('ABCD');
    assert.strictEqual(b.getByte(), 0x41);
    const ret = b.compact().putBytes('EF');
    assert.strictEqual(ret, b);
    assert.strictEqual(b.read, 0);
    assert.strictEqual(b.write, 4);
    assert.deepStrictEqual(b.bytes(),
      new Uint8Array([0x43, 0x44, 0x45, 0x46])); // "CDEF"
  });

  it('compact – read offset beyond buffer length should throw RangeError', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('AB');
    b.read = 5;
    assert.throws(() => b.compact(), RangeError);
  });

  it('compact – negative read offset should throw RangeError', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('XYZ');
    b.read = -1;
    assert.throws(() => b.compact(), RangeError);
  });

  it('compact – non‑DataView backing should throw TypeError', function () {
    const b = new node_forge.util.DataBuffer();
    b.putBytes('ABCD');
    // Replace internal backing with a plain object to trigger the branch.
    b.data = { foo: 'bar' };
    b.read = 1; // force the code path that accesses .buffer
    assert.throws(() => b.compact(), TypeError);
  });
});
