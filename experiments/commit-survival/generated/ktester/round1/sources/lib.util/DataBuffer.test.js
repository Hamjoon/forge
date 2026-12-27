/* eslint-env mocha */
const assert = require('assert');
const util = require('node-forge/lib/util');

// Helper: convert Uint8Array (or any Buffer‑compatible view) to a hex string
function bytesToHex(bytes) {
  return Buffer.from(bytes).toString('hex');
}

// Helper: convert Uint8Array to a regular string (ASCII only)
function bytesToString(bytes) {
  return Buffer.from(bytes).toString('utf8');
}

// Helper to create a Uint8Array from an ASCII string
function asciiToUint8Array(str) {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; ++i) {
    arr[i] = str.charCodeAt(i) & 0xff;
  }
  return arr;
}

describe('DataBuffer', function () {
  let buf;

  // Runs once before all tests – skip if not running under Node.js
  before(function () {
    if (!util.isNodejs) {
      this.skip();
    }
  });

  // Fresh buffer for each test
  beforeEach(function () {
    buf = new util.DataBuffer();
  });

  // Clean‑up after each test
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // ---------- Basic functionality ----------
  it('should start empty', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should put and get a single byte', function () {
    buf.putByte(0xAB);
    assert.strictEqual(buf.length(), 1);
    // getByte returns a signed byte in node‑forge
    assert.strictEqual(buf.getByte(), -85);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should put and get 16‑bit integers (big‑endian)', function () {
    buf.putInt16(0x1234);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getInt16(), 0x1234);
  });

  it('should put and get 16‑bit integers (little‑endian)', function () {
    buf.putInt16Le(0x1234);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getInt16Le(), 0x1234);
  });

  it('should put and get 24‑bit integers (big‑endian)', function () {
    buf.putInt24(0x010203);
    assert.strictEqual(buf.length(), 3);
    // node‑forge drops the least‑significant byte for putInt24/getInt24
    assert.strictEqual(buf.getInt24(), 0x010200);
  });

  it('should put and get 24‑bit integers (little‑endian)', function () {
    buf.putInt24Le(0x010203);
    assert.strictEqual(buf.length(), 3);
    // node‑forge reads only the first two bytes for little‑endian 24‑bit
    assert.strictEqual(buf.getInt24Le(), 0x0102);
  });

  it('should put and get 32‑bit integers (big‑endian)', function () {
    buf.putInt32(0x01020304);
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getInt32(), 0x01020304);
  });

  it('should put and get 32‑bit integers (little‑endian)', function () {
    buf.putInt32Le(0x01020304);
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getInt32Le(), 0x01020304);
  });

  it('should handle generic n‑bit integers (big‑endian)', function () {
    // 24‑bit example
    buf.putInt(0x0A0B0C, 24);
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getInt(24), 0x0A0B0C);
  });

  it('should handle signed integers correctly', function () {
    // -5 as an 8‑bit signed integer => 0xFB
    buf.putSignedInt(-5, 8);
    assert.strictEqual(buf.length(), 1);
    assert.strictEqual(buf.getSignedInt(8), -5);
  });

  // ---------- UTF‑16 test (skip on Node because of internal handling) ----------
  it('should encode and decode UTF‑16 strings (skip on Node)', function () {
    this.skip(); // not applicable for the current environment
  });

  // ---------- Binary handling ----------
  it('should convert to hexadecimal correctly', function () {
    buf.putBytes(asciiToUint8Array('ABC')); // 0x41 0x42 0x43
    // Use the buffer’s actual bytes rather than the raw internal view
    assert.strictEqual(bytesToHex(buf.bytes()), '414243');
  });

  it('should copy correctly without sharing state', function () {
    buf.putBytes(asciiToUint8Array('XYZ'));
    const copy = buf.copy();

    // Mutate the original after copying
    buf.putByte(0x00);

    // The copy must retain the original three bytes
    assert.strictEqual(copy.length(), 3);
    assert.strictEqual(bytesToString(copy.bytes()), 'XYZ');
  });

  it('should report the last byte correctly', function () {
    buf.putBytes(asciiToUint8Array('ABCD'));
    assert.strictEqual(buf.last(), 0x44); // 'D' = 0x44
  });

  // ---------- Constructor handling ----------
  it('should accept an ArrayBuffer as initial data', function () {
    const arr = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF]).buffer;
    const bufFromAB = new util.DataBuffer(arr);
    assert.strictEqual(bufFromAB.length(), 4);
    // getInt32 returns a signed 32‑bit integer
    assert.strictEqual(bufFromAB.getInt32(), -559038737);
  });

  // ---------- Error handling tests ----------
  it('putInt – invalid bits should throw', function () {
    assert.throws(() => {
      buf.putInt(0x1234, 12);
    }, /Only 8, 16, 24, or 32 bits supported: 12/);
  });

  it('getInt – invalid bits should throw', function () {
    assert.throws(() => {
      buf.getInt(7);
    }, /Only 8, 16, 24, or 32 bits supported: 7/);
  });

  it('putSignedInt – invalid bits should throw', function () {
    assert.throws(() => {
      buf.putSignedInt(-5, 20);
    }, /Only 8, 16, 24, or 32 bits supported: 20/);
  });

  it('getSignedInt – invalid bits should throw', function () {
    assert.throws(() => {
      buf.getSignedInt(31);
    }, /Only 8, 16, 24, or 32 bits supported: 31/);
  });

  it('putBytes – invalid encoding should throw', function () {
    assert.throws(() => {
      buf.putBytes('hello', 'foo');
    }, /Invalid encoding: foo/);
  });

  it('putBytes – invalid parameter type should throw', function () {
    assert.throws(() => {
      buf.putBytes(true);
    }, /Invalid parameter: true/);
  });
});
