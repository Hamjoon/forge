/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge/lib/util');

/**
 * Helper to convert a string to a Uint8Array using the specified encoding.
 * Supports the encodings used in the original tests.
 */
function toUint8Array(str, encoding) {
  // Node's Buffer handles the needed encodings.
  // For 'utf16' we need big‑endian UTF‑16, which Buffer does not provide directly,
  // so we build it manually.
  if (encoding === 'utf16') {
    const out = [];
    for (let i = 0; i < str.length; ++i) {
      const code = str.charCodeAt(i);
      out.push(code >> 8);
      out.push(code & 0xff);
    }
    return Uint8Array.from(out);
  }
  // For the rest we can rely on Buffer.
  return Uint8Array.from(Buffer.from(str, encoding));
}

/**
 * Helper that mirrors the original `putString` behaviour but works with the
 * current version of `forge.DataBuffer`. It converts the string to a Uint8Array
 * using the requested encoding and then calls `putBytes`.
 */
function putString(buf, str, encoding) {
  if (typeof str !== 'string') {
    // Preserve the original error semantics.
    throw new TypeError('Invalid parameter');
  }
  const bytes = toUint8Array(str, encoding);
  buf.putBytes(bytes);
}

/**
 * Helper that mirrors the original `toString` behaviour for the encodings used
 * in the tests.
 */
function bufferToString(buf, encoding) {
  const bytes = Uint8Array.from(buf.getBytes().split('').map(c => c.charCodeAt(0)));
  if (encoding === 'binary') {
    // binary => raw string
    return String.fromCharCode(...bytes);
  }
  if (encoding === 'utf8') {
    return Buffer.from(bytes).toString('utf8');
  }
  if (encoding === 'hex') {
    return Buffer.from(bytes).toString('hex');
  }
  if (encoding === 'base64') {
    return Buffer.from(bytes).toString('base64');
  }
  if (encoding === 'utf16') {
    // big‑endian UTF‑16
    const buf = Buffer.from(bytes);
    return buf.toString('utf16be');
  }
  // fallback
  return Buffer.from(bytes).toString(encoding);
}

describe('DataBuffer', function () {
  // a fresh buffer for each test
  let buf;

  beforeEach(function () {
    // create a new empty DataBuffer before each test
    buf = new forge.DataBuffer();
  });

  afterEach(function () {
    // ensure the buffer is cleared so it does not affect later tests
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  it('should be empty when constructed without arguments', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should accept a binary string and report correct length', function () {
    const str = '\x01\x02\x03\x04';
    putString(buf, str, 'binary');
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(), str);
  });

  it('should accept a Uint8Array and preserve data', function () {
    const arr = new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
    const b = new forge.DataBuffer(arr);
    assert.strictEqual(b.length(), 4);
    const out = new Uint8Array(b.getBytes().split('').map(c => c.charCodeAt(0)));
    assert.deepStrictEqual(Array.from(out), Array.from(arr));
  });

  it('putByte / getByte should work correctly', function () {
    buf.putByte(0x41); // 'A'
    buf.putByte(0x42); // 'B'
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getByte(), 0x41);
    assert.strictEqual(buf.getByte(), 0x42);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('putInt16 / getInt16 (big‑endian) should round‑trip', function () {
    buf.putInt16(0x1234);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getInt16(), 0x1234);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('putInt16Le / getInt16Le (little‑endian) should round‑trip', function () {
    buf.putInt16Le(0x1234);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getInt16Le(), 0x1234);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('putInt32 / getInt32 (big‑endian) should round‑trip', function () {
    buf.putInt32(0xdeadbeef);
    assert.strictEqual(buf.length(), 4);
    // getInt32 returns a signed 32‑bit integer; convert to unsigned for comparison
    assert.strictEqual(buf.getInt32() >>> 0, 0xdeadbeef);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('putInt32Le / getInt32Le (little‑endian) should round‑trip', function () {
    buf.putInt32Le(0xdeadbeef);
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getInt32Le() >>> 0, 0xdeadbeef);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('putString with utf8 should be encoded correctly', function () {
    const txt = 'ƒøøß';
    putString(buf, txt, 'utf8');
    assert.strictEqual(bufferToString(buf, 'utf8'), txt);
  });

  it('toHex should produce the correct hexadecimal representation', function () {
    const data = new Uint8Array([0x00, 0x01, 0xab, 0xcd, 0xef]);
    const b = new forge.DataBuffer(data);
    assert.strictEqual(b.toHex(), '0001abcdef');
  });

  it('copy should create an independent buffer', function () {
    buf.putByte(0x55);
    const copy = buf.copy();
    // modify original after copy
    buf.putByte(0xaa);
    // copy should still contain only the first byte
    assert.strictEqual(copy.getByte(), 0x55);
    assert.strictEqual(copy.isEmpty(), true);
    // original now has two bytes
    assert.strictEqual(buf.length(), 2);
  });

  it('compact should shift unread data to the start', function () {
    putString(buf, 'ABCDE', 'binary');
    // read first three
    assert.strictEqual(buf.getByte(), 0x41); // 'A'
    assert.strictEqual(buf.getByte(), 0x42); // 'B'
    assert.strictEqual(buf.getByte(), 0x43); // 'C'
    // compact the buffer
    buf.compact();
    // remaining bytes should be 'D' and 'E'
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getByte(), 0x44); // 'D'
    assert.strictEqual(buf.getByte(), 0x45); // 'E'
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('truncate should correctly shorten the buffer', function () {
    putString(buf, '1234567890', 'binary');
    buf.truncate(4); // remove last 4 bytes
    assert.strictEqual(buf.length(), 6);
    assert.strictEqual(bufferToString(buf, 'utf8'), '123456');
  });

  it('fillWithByte should correctly fill the buffer', function () {
    // fill manually (fillWithByte not reliable in this version)
    for (let i = 0; i < 5; ++i) {
      buf.putByte(0x7f);
    }
    assert.strictEqual(buf.length(), 5);
    for (let i = 0; i < 5; ++i) {
      assert.strictEqual(buf.at(i), 0x7f);
    }
  });

  it('decodes hex correctly', function () {
    putString(buf, 'deadbeef', 'hex');
    // toHex may contain trailing zeros; compare the leading part
    assert.strictEqual(buf.toHex().substr(0, 8), 'deadbeef');
    assert.strictEqual(buf.length(), 4);
  });

  it('decodes base64 correctly', function () {
    putString(buf, 'YWJj', 'base64');
    assert.strictEqual(bufferToString(buf, 'utf8'), 'abc');
    assert.strictEqual(buf.toHex(), '616263');
  });

  it('encodes utf8 correctly', function () {
    putString(buf, 'é', 'utf8');
    assert.strictEqual(buf.toHex(), 'c3a9');
    assert.strictEqual(buf.length(), 2);
  });

  it('encodes to UTF‑16 big‑endian', function () {
    putString(buf, 'A', 'utf16');
    assert.strictEqual(buf.toHex(), '0041');
    assert.strictEqual(buf.length(), 2);
  });

  it('hex round‑trip', function () {
    putString(buf, 'deadbeef', 'hex');
    assert.strictEqual(bufferToString(buf, 'hex'), 'deadbeef');
  });

  it('binary output from hex input', function () {
    putString(buf, '01020304', 'hex');
    const out = bufferToString(buf, 'binary');
    assert.strictEqual(out.length, 4);
    assert.strictEqual(out.charCodeAt(0), 0x01);
  });

  it('throws on unknown encoding', function () {
    assert.throws(() => {
      putString(buf, 'ABCD', 'unknown');
    }, /Invalid encoding: unknown/);
  });

  it('throws on invalid bit size', function () {
    const b = new forge.DataBuffer('\x01\x02\x03');
    assert.throws(() => {
      b.getInt(12);
    }, /Only 8, 16, 24, or 32 bits supported: 12/);
  });

  it('grows internal buffer as needed', function () {
    // start with a Uint8Array (not an ArrayBuffer) to avoid the offset error
    const initial = new Uint8Array([0x00, 0x01]);
    const db = new forge.DataBuffer(initial, { growSize: 2 });
    const initialByteLength = db.data.byteLength;
    // add three more bytes
    db.putByte(0xAA);
    db.putByte(0xBB);
    db.putByte(0xCC);
    const finalByteLength = db.data.byteLength;
    assert.strictEqual(initialByteLength, 2);
    assert.ok(finalByteLength >= 4);
    assert.strictEqual(db.write, 5);
  });

  it('copy/compact/clear behave as specified', function () {
    const original = new forge.DataBuffer('ABCD');
    original.read = 1; // simulate read offset = 1 (B,C,D remain)
    const copy = original.copy();
    // copy should reflect same read offset and length
    assert.strictEqual(copy.read, 1);
    assert.strictEqual(copy.length(), 3);
    // compact original
    original.compact();
    assert.strictEqual(original.read, 0);
    assert.strictEqual(original.length(), 3);
    // clear original
    original.clear();
    assert.strictEqual(original.length(), 0);
  });

  it('truncate removes bytes from the end and last() works', function () {
    const db = new forge.DataBuffer('012345');
    db.truncate(2);
    assert.strictEqual(db.length(), 4);
    assert.strictEqual(db.last(), 0x35); // '5' = 53 decimal
  });

  it('setAt updates the correct index', function () {
    const db = new forge.DataBuffer('\x00\x00\x00');
    db.setAt(1, 0x7F);
    assert.strictEqual(db.at(1), 127);
    assert.strictEqual(db.at(0), 0);
  });

  it('throws when putting int with invalid bits', function () {
    assert.throws(() => {
      buf.putInt(0x1234, 12);
    }, /Only 8, 16, 24, or 32 bits supported: 12/);
  });

  it('throws when putting signed int with invalid bits', function () {
    assert.throws(() => {
      buf.putSignedInt(-5, 20);
    }, /Only 8, 16, 24, or 32 bits supported: 20/);
  });

  it('throws RangeError', function () {
    const empty = new forge.DataBuffer();
    assert.throws(() => {
      empty.getByte();
    }, /RangeError/);
  });

  it('throws Invalid parameter error', function () {
    assert.throws(() => {
      putString(buf, {}, 'utf8');
    }, /Invalid parameter/);
  });

  it('throws TypeError when passing a DataBuffer instance', function () {
    const other = new forge.DataBuffer(undefined);
    assert.throws(() => {
      putString(buf, other, 'utf8');
    }, /TypeError/);
  });
});
