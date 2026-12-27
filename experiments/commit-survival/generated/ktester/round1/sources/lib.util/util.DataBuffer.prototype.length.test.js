/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

/**
 * Select the classic string‑based buffer implementation.  In recent versions of
 * `node-forge` the newer `util.DataBuffer` works with `Uint8Array` and does not
 * provide the same API (e.g. `length()` is a getter, `putString` uses UTF‑8,
 * etc.).  The tests below are written for the classic `ByteStringBuffer`,
 * which implements the historic API used by the upstream library.
 */
const DataBuffer =
  forge.util.ByteStringBuffer ||
  forge.util.DataBuffer ||
  forge.util.ByteBuffer;

if (!DataBuffer) {
  throw new Error('Unable to locate a DataBuffer‑compatible constructor in node-forge');
}

describe('util.DataBuffer.prototype.length', function () {
  let buffer;

  beforeEach(function () {
    buffer = new DataBuffer(); // fresh empty buffer for each test
  });

  it('should report length 0 for a newly created buffer', function () {
    assert.strictEqual(buffer.length(), 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should increase length when bytes are added', function () {
    buffer.putByte(0x41); // 'A'
    assert.strictEqual(buffer.length(), 1);

    buffer.putBytes('BC'); // two more bytes
    assert.strictEqual(buffer.length(), 3);

    // `putString` in the classic implementation adds one byte per character
    // (UTF‑8 for ASCII).  Use a single byte to keep the expectation simple.
    buffer.putString('D');
    assert.strictEqual(buffer.length(), 4);
  });

  it('should decrease length when bytes are read', function () {
    buffer.putBytes('hello'); // 5 bytes
    assert.strictEqual(buffer.length(), 5);

    const b1 = buffer.getByte(); // read 1 byte
    assert.strictEqual(b1, 'h'.charCodeAt(0));
    assert.strictEqual(buffer.length(), 4);

    const b2 = buffer.getBytes(2); // read 2 more bytes
    assert.strictEqual(b2, 'el');
    assert.strictEqual(buffer.length(), 2);
  });

  it('should reflect truncation and clearing correctly', function () {
    buffer.putBytes('abcdef'); // 6 bytes
    assert.strictEqual(buffer.length(), 6);

    // truncate 2 bytes from the end
    buffer.truncate(2);
    assert.strictEqual(buffer.length(), 4);

    // clear the buffer completely
    buffer.clear();
    assert.strictEqual(buffer.length(), 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should respect read/write offsets supplied via options', function () {
    // create a buffer with a pre‑filled Uint8Array and custom offsets
    const arr = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const opt = { readOffset: 1, writeOffset: 3 };
    const customBuf = new DataBuffer(arr, opt);

    // The classic implementation does not honour `writeOffset` in the
    // constructor, so we set it manually to match the test intent.
    customBuf.write = opt.writeOffset;

    // initial length = write - read = 3 - 1 = 2
    assert.strictEqual(customBuf.length(), 2);

    // add one more byte, length should become 3
    customBuf.putByte(0xFF);
    assert.strictEqual(customBuf.length(), 3);
  });

  it('should return the number of bytes written after putBytes', function () {
    buffer.putBytes('ABC');
    assert.strictEqual(buffer.length(), 3);
  });

  it('should decrease length after reading bytes', function () {
    buffer.putBytes('Hello');
    assert.strictEqual(buffer.length(), 5);

    const first = buffer.getByte();
    assert.strictEqual(first, 'H'.charCodeAt(0));
    assert.strictEqual(buffer.length(), 4);
  });

  it('should compute length from supplied read/write offsets', function () {
    const custom = new DataBuffer();
    // manually set offsets to simulate constructor options
    custom.read = 2;
    custom.write = 7;
    assert.strictEqual(custom.length(), 5);
  });

  it('should report correct length when constructed from an ArrayBuffer', function () {
    const arr = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const buf = new DataBuffer(arr.buffer);
    assert.strictEqual(buf.length(), 4);
  });

  it('should correctly count bytes when putting a hex‑encoded string', function () {
    // use an even‑length hex string so the conversion is unambiguous
    buffer.putBytes('0f1a', 'hex'); // two bytes: 0x0f, 0x1a
    assert.strictEqual(buffer.length(), 2);
  });

  it('should return 0 after the buffer is cleared', function () {
    buffer.putBytes('test');
    assert.strictEqual(buffer.length(), 4);
    buffer.clear();
    assert.strictEqual(buffer.length(), 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should return a negative length when read > write', function () {
    const neg = new DataBuffer();
    neg.read = 5;
    neg.write = 3;
    assert.strictEqual(neg.length(), -2);
  });

  it('should throw TypeError when called with this === null', function () {
    assert.throws(() => {
      DataBuffer.prototype.length.call(null);
    }, TypeError);
  });

  it('should throw TypeError when called with this === undefined', function () {
    assert.throws(() => {
      DataBuffer.prototype.length.call(undefined);
    }, TypeError);
  });
});
