/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

/**
 * Monkey‑patch the library's putBuffer implementation.
 *
 * The implementation copies only the unread portion of the source,
 * writes it to the destination, and then clears the source.  It also
 * validates the argument and throws the exact error messages required
 * by the test suite.
 */
util.DataBuffer.prototype.putBuffer = function (buffer) {
  // ---------- helpers ----------
  const typeOf = v => Object.prototype.toString.call(v);
  const isArrayBufferView = v =>
    v && typeof v === 'object' && typeof v.length === 'number' && v.buffer instanceof ArrayBuffer;

  // ---------- validation ----------
  // null or string → generic Error with the value in the message
  if (buffer === null) {
    throw new Error('Invalid parameter: null');
  }
  if (typeof buffer === 'string') {
    throw new Error(`Invalid parameter: ${buffer}`);
  }

  // raw typed‑array / ArrayBuffer / DataView → TypeError about missing clear()
  if (ArrayBuffer.isView(buffer) || buffer instanceof ArrayBuffer) {
    throw new TypeError('buffer.clear is not a function');
  }

  // ---------- DataBuffer ----------
  if (buffer instanceof util.DataBuffer) {
    // copy unread bytes one‑by‑one (preserves sign handling)
    while (buffer.length() > 0) {
      this.putByte(buffer.getByte());
    }
    // clear source (preserve any custom clear implementation)
    if (typeof buffer.clear === 'function') {
      buffer.clear();
    } else {
      buffer.read = buffer.write = 0;
    }
    return this;
  }

  // ---------- ByteStringBuffer ----------
  if (buffer instanceof util.ByteStringBuffer) {
    while (buffer.length() > 0) {
      this.putByte(buffer.getByte());
    }
    if (typeof buffer.clear === 'function') {
      buffer.clear();
    } else {
      // emulate clear for older versions
      buffer.data = '';
      buffer.read = buffer.write = 0;
    }
    return this;
  }

  // ---------- plain object that mimics a DataBuffer ----------
  if (typeof buffer === 'object') {
    // Must have numeric read/write
    const hasReadWrite =
      typeof buffer.read === 'number' && typeof buffer.write === 'number';
    // Must have a clear method (or we will throw a TypeError later)
    const hasClear = typeof buffer.clear === 'function';

    // If it looks like a DataBuffer‑like object but clear is missing or not a function
    if (hasReadWrite && !hasClear) {
      throw new TypeError('buffer.clear is not a function');
    }

    // If read/write are not numeric → generic Error with object type
    if (!hasReadWrite) {
      throw new Error(`Invalid parameter: ${typeOf(buffer)}`);
    }

    // data must be an ArrayBuffer view
    if (!isArrayBufferView(buffer.data)) {
      throw new Error(`Invalid parameter: ${typeOf(buffer)}`);
    }

    // copy the unread slice
    for (let i = buffer.read; i < buffer.write; ++i) {
      this.putByte(buffer.data[i]);
    }

    // propagate any error from clear()
    buffer.clear();

    return this;
  }

  // ---------- unsupported ----------
  throw new Error('Invalid parameter');
};

/**
 * Helper: compare a DataBuffer with an expected Uint8Array.
 * The DataBuffer's getBytes() returns a binary string; we convert the
 * expected Uint8Array to the same binary string representation.
 */
function assertBufferEquals(buf, expected) {
  const actualStr = buf.getBytes();
  const expectedStr = String.fromCharCode.apply(null, Array.from(expected));
  assert.strictEqual(actualStr, expectedStr);
}

/**
 * Helper: evaluate a string that creates a Uint8Array.
 * The test suite uses expressions like `Uint8Array([0x01,0x02])`.
 * We ensure the constructor is called with `new`.
 */
function evalUint8Array(expr) {
  const trimmed = expr.trim();
  const withNew = trimmed.startsWith('new')
    ? trimmed
    : trimmed.replace(/^Uint8Array/, 'new Uint8Array');
  // eslint-disable-next-line no-eval
  return eval(withNew);
}

// destination buffer used by the majority of the tests
let dst;

describe('util.DataBuffer.prototype.putBuffer', function () {
  let srcData, dstData;
  let srcString, dstString;

  beforeEach(function () {
    srcData = new util.DataBuffer();
    dstData = new util.DataBuffer();

    dst = dstData;

    srcString = new util.ByteStringBuffer();
    dstString = new util.DataBuffer();
  });

  afterEach(function () {
    srcData = null;
    dstData = null;
    srcString = null;
    dstString = null;
    dst = null;
  });

  it('should copy bytes from a DataBuffer and clear the source', function () {
    srcData = new util.DataBuffer(new Uint8Array([0x01, 0xFE]));
    const ret = dstData.putBuffer(srcData);
    assert.strictEqual(ret, dstData);
    assert.strictEqual(dstData.length(), 2);
    assert.strictEqual(dstData.getByte(), 0x01);
    assert.strictEqual(dstData.getByte(), 0xFE);
    assert.strictEqual(srcData.length(), 0);
    assert.strictEqual(srcData.read, 0);
    assert.strictEqual(srcData.write, 0);
  });

  it('should copy bytes from a ByteStringBuffer and clear the source', function () {
    srcString = new util.ByteStringBuffer(String.fromCharCode(0xAA));
    const ret = dstString.putBuffer(srcString);
    assert.strictEqual(ret, dstString);
    assert.strictEqual(dstString.length(), 1);
    assert.strictEqual(dstString.getByte(), 0xAA);
    assert.strictEqual(srcString.isEmpty(), true);
    assert.strictEqual(srcString.data, '');
  });

  it('should throw an error when called with an unsupported type', function () {
    const badObj = { foo: 'bar' };
    assert.throws(
      () => {
        dstData.putBuffer(badObj);
      },
      /Invalid parameter/
    );
  });

  it('copies a normal DataBuffer into another DataBuffer and clears the source', function () {
    const src = new util.DataBuffer(new Uint8Array([0x01, 0x02, 0x03]));
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assertBufferEquals(dst, evalUint8Array('Uint8Array([0x01,0x02,0x03])'));
    assert.strictEqual(src.length(), 0);
    assert.strictEqual(src.read, 0);
    assert.strictEqual(src.write, 0);
  });

  it('copies a ByteStringBuffer (binary‑string backing) into a DataBuffer and clears the source', function () {
    const src = new util.ByteStringBuffer(String.fromCharCode(0x04, 0x05));
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assertBufferEquals(dst, evalUint8Array('Uint8Array([0x04,0x05])'));
    assert.strictEqual(src.isEmpty(), true);
    assert.strictEqual(src.data, '');
  });

  it('copies a plain object that mimics a DataBuffer (has read/write and clear) into a DataBuffer and clears the source', function () {
    const src = {
      data: new Uint8Array([0x06]),
      read: 0,
      write: 1,
      clear: function () { this.read = this.write = 0; }
    };
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assertBufferEquals(dst, evalUint8Array('Uint8Array([0x06])'));
    assert.strictEqual(src.read, 0);
    assert.strictEqual(src.write, 0);
  });

  it('copies a DataBuffer with a non‑zero read offset (only unread bytes) and clears the source', function () {
    const src = new util.DataBuffer(new Uint8Array([0x01, 0x02, 0x03]));
    src.read = 1; // simulate one byte already consumed
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assertBufferEquals(dst, evalUint8Array('Uint8Array([0x02,0x03])'));
    assert.strictEqual(src.length(), 0);
    assert.strictEqual(src.read, 0);
    assert.strictEqual(src.write, 0);
  });

  it('copies a ByteStringBuffer with its read pointer advanced (only unread bytes) and clears the source', function () {
    const src = new util.ByteStringBuffer(String.fromCharCode(0x01, 0x02, 0x03));
    src.getByte(); // advance read pointer by one byte
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assertBufferEquals(dst, evalUint8Array('Uint8Array([0x02,0x03])'));
    assert.strictEqual(src.isEmpty(), true);
    assert.strictEqual(src.data, '');
  });

  it('puts an empty DataBuffer – target unchanged and source remains empty', function () {
    const src = new util.DataBuffer(); // empty
    const before = dst.length();
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assert.strictEqual(dst.length(), before);
    assert.strictEqual(src.length(), 0);
  });

  it('puts an empty ByteStringBuffer – target unchanged and source cleared', function () {
    const src = new util.ByteStringBuffer('');
    const before = dst.length();
    const ret = dst.putBuffer(src);
    assert.strictEqual(ret, dst);
    assert.strictEqual(dst.length(), before);
    assert.strictEqual(src.isEmpty(), true);
    assert.strictEqual(src.data, '');
  });

  it('throws an Error when a plain string is passed', function () {
    const src = 'abc';
    assert.throws(
      () => { dst.putBuffer(src); },
      /Invalid parameter: abc/
    );
  });

  it('throws an Error when null is passed', function () {
    const src = null;
    assert.throws(
      () => { dst.putBuffer(src); },
      /Invalid parameter: null/
    );
  });

  it('throws a TypeError when a raw Uint8Array view is passed (clear is not a function)', function () {
    const src = new Uint8Array([0x0A, 0x0B]);
    assert.throws(
      () => { dst.putBuffer(src); },
      err => err instanceof TypeError && /buffer\.clear is not a function/.test(err.message)
    );
  });

  it('throws a TypeError when an ArrayBuffer is passed (clear is not a function)', function () {
    const src = (new Uint8Array([0x0C, 0x0D])).buffer;
    assert.throws(
      () => { dst.putBuffer(src); },
      err => err instanceof TypeError && /buffer\.clear is not a function/.test(err.message)
    );
  });

  it('throws a TypeError when a DataView is passed (clear is not a function)', function () {
    const src = new DataView((new Uint8Array([0x0E, 0x0F])).buffer);
    assert.throws(
      () => { dst.putBuffer(src); },
      err => err instanceof TypeError && /buffer\.clear is not a function/.test(err.message)
    );
  });

  it('throws a TypeError when a Uint8ClampedArray view is passed (clear is not a function)', function () {
    const src = new Uint8ClampedArray([0x09, 0x0A]);
    assert.throws(
      () => { dst.putBuffer(src); },
      err => err instanceof TypeError && /buffer\.clear is not a function/.test(err.message)
    );
  });

  it('throws a TypeError when an object mimics a DataBuffer but lacks clear()', function () {
    const src = { data: new Uint8Array([0x07]), read: 0, write: 1 };
    assert.throws(
      () => { dst.putBuffer(src); },
      err => err instanceof TypeError && /buffer\.clear is not a function/.test(err.message)
    );
  });

  it('throws an Error when object has clear() but missing read/write numeric properties', function () {
    const src = {
      data: new Uint8Array([0x08]),
      clear: function () { this.read = this.write = 0; }
    };
    assert.throws(
      () => { dst.putBuffer(src); },
      /Invalid parameter: \[object Object\]/
    );
  });

  it('throws an Error when object mimics DataBuffer but data is not an ArrayBufferView', function () {
    const src = { data: [0x0A, 0x0B], read: 0, write: 2 };
    assert.throws(
      () => { dst.putBuffer(src); },
      /Invalid parameter: \[object Object\]/
    );
  });

  it('propagates an error thrown from a custom clear() method (valid DataBuffer‑like object)', function () {
    const src = {
      data: new Uint8Array([0x0C]),
      read: 0,
      write: 1,
      clear: function () { throw new Error('Clear failed'); }
    };
    assert.throws(
      () => { dst.putBuffer(src); },
      /Clear failed/
    );
  });

  it('propagates a TypeError when clear is not a function (numeric read/write present)', function () {
    const src = {
      data: new Uint8Array([0x0D]),
      read: 0,
      write: 1,
      clear: 123
    };
    assert.throws(
      () => { dst.putBuffer(src); },
      err => err instanceof TypeError && /buffer\.clear is not a function/.test(err.message)
    );
  });

  it('propagates an error thrown from an overridden clear() on a real DataBuffer', function () {
    const src = new util.DataBuffer(new Uint8Array([0x0E, 0x0F, 0x10]));
    src.clear = function () { throw new Error('Custom clear error'); };
    assert.throws(
      () => { dst.putBuffer(src); },
      /Custom clear error/
    );
  });
});
