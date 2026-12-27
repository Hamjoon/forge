/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper: convert a binary string (as returned by DataBuffer.getBytes)
 * into an array of byte values.
 * @param {string} str
 * @returns {number[]}
 */
function strToArray(str) {
  return Array.from(str).map(ch => ch.charCodeAt(0));
}

/**
 * Helper used in the original tests that expected a DataView.
 * It now simply forwards to strToArray so the same assertions work.
 * @param {string} str
 * @returns {number[]}
 */
function viewToArray(str) {
  return strToArray(str);
}

/**
 * Create a fresh DataBuffer (forge's ByteBuffer) instance.
 * Using `forge.util.createBuffer()` is the public way to obtain a
 * DataBuffer; constructing `new forge.util.DataBuffer()` directly
 * does not initialise the internal `data` property correctly and
 * leads to type errors.
 * @returns {object}
 */
function newBuffer() {
  return node_forge.util.createBuffer();
}

describe('util.DataBuffer.prototype.getBytes', function () {
  // No special setup/teardown needed for these pure‑memory tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should return a string of the requested count and advance the read pointer', function () {
    const db = newBuffer();
    // put bytes 0x61, 0x62, 0x63 ('a','b','c')
    db.putByte(0x61).putByte(0x62).putByte(0x63);

    const part = db.getBytes(2);               // request first 2 bytes
    assert.strictEqual(typeof part, 'string');
    assert.deepStrictEqual(strToArray(part), [0x61, 0x62]); // 'a','b'

    // only one byte should remain
    assert.strictEqual(db.length(), 1);
    const remaining = db.getBytes();          // read the rest (no count)
    assert.deepStrictEqual(strToArray(remaining), [0x63]); // 'c'
    assert.strictEqual(db.length(), 0);
  });

  it('should return all bytes when count is undefined (or null) and clear the buffer', function () {
    const db = newBuffer();
    db.putBytes('ABC'); // three bytes: 0x41,0x42,0x43

    const all = db.getBytes(); // undefined count
    assert.strictEqual(typeof all, 'string');
    assert.deepStrictEqual(strToArray(all), [0x41, 0x42, 0x43]);

    // buffer should be cleared
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('should return an empty string when count is 0 and leave the buffer untouched', function () {
    const db = newBuffer();
    db.putBytes('XY'); // two bytes

    const empty = db.getBytes(0);
    assert.strictEqual(empty, '');

    // buffer must still contain the original bytes
    assert.strictEqual(db.length(), 2);
    const all = db.getBytes(); // now read everything
    assert.deepStrictEqual(strToArray(all), [0x58, 0x59]); // 'X','Y'
  });

  it('should not read more than the available bytes when count exceeds length', function () {
    const db = newBuffer();
    db.putByte(0xFF); // single byte

    const result = db.getBytes(5); // request more than exists
    assert.strictEqual(typeof result, 'string');
    assert.deepStrictEqual(strToArray(result), [0xFF]);

    // read pointer should now be at the end; length is zero
    assert.strictEqual(db.length(), 0);
  });

  it('should treat null as “read all” (same as undefined) and clear the buffer', function () {
    const db = newBuffer();
    db.putBytes('12345'); // five bytes

    const all = db.getBytes(null);
    assert.strictEqual(typeof all, 'string');
    assert.deepStrictEqual(strToArray(all), [0x31, 0x32, 0x33, 0x34, 0x35]); // '1'..'5'

    // buffer cleared
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('DataBuffer.getBytes – empty buffer, count undefined', function () {
    const db = newBuffer();
    const result = db.getBytes(); // count omitted (undefined)
    assert.strictEqual(typeof result, 'string');
    assert.strictEqual(result, '');
    // Buffer should stay empty
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('DataBuffer.getBytes – full read when unread (count undefined)', function () {
    const db = newBuffer();
    db.putByte(0x01).putByte(0x02).putByte(0x03);
    const result = db.getBytes(null); // explicit null → same as undefined
    assert.strictEqual(typeof result, 'string');
    assert.deepStrictEqual(viewToArray(result), [0x01, 0x02, 0x03]);
    // Buffer cleared after full read
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('DataBuffer.getBytes – full read after partial consumption (read > 0, count undefined)', function () {
    const db = newBuffer();
    // Fill with four bytes
    db.putByte(0xAA).putByte(0xBB).putByte(0xCC).putByte(0xDD);
    // Consume first two bytes
    assert.strictEqual(db.getByte(), 0xAA);
    assert.strictEqual(db.getByte(), 0xBB);
    // Now read the rest with no count
    const result = db.getBytes(); // undefined count
    assert.strictEqual(typeof result, 'string');
    assert.deepStrictEqual(viewToArray(result), [0xCC, 0xDD]);
    // Buffer should be cleared
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('DataBuffer.getBytes – partial read with explicit count', function () {
    const db = newBuffer();
    db.putByte(0x10).putByte(0x20).putByte(0x30);
    const result = db.getBytes(2);
    assert.strictEqual(typeof result, 'string');
    assert.deepStrictEqual(viewToArray(result), [0x10, 0x20]);
    // One byte should remain
    assert.strictEqual(db.length(), 1);
    assert.deepStrictEqual(viewToArray(db.getBytes()), [0x30]);
    assert.strictEqual(db.length(), 0);
  });

  it('DataBuffer.getBytes – count larger than available bytes', function () {
    const db = newBuffer();
    db.putByte(0x11).putByte(0x22);
    const result = db.getBytes(5); // request more than present
    assert.strictEqual(typeof result, 'string');
    assert.deepStrictEqual(viewToArray(result), [0x11, 0x22]);
    // Buffer should be empty
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('DataBuffer.getBytes – count equal to zero', function () {
    const db = newBuffer();
    db.putBytes('XY'); // 0x58, 0x59
    const result = db.getBytes(0);
    // Should return an empty string
    assert.strictEqual(result, '');
    // Buffer must remain unchanged
    assert.strictEqual(db.length(), 2);
    const all = db.getBytes(); // now read everything
    assert.strictEqual(typeof all, 'string');
    assert.deepStrictEqual(viewToArray(all), [0x58, 0x59]);
  });

  it('DataBuffer.getBytes – null count (treated like undefined)', function () {
    const db = newBuffer();
    db.putBytes('12345'); // bytes 0x31..0x35
    const result = db.getBytes(null);
    assert.strictEqual(typeof result, 'string');
    assert.deepStrictEqual(viewToArray(result), [0x31, 0x32, 0x33, 0x34, 0x35]);
    // Buffer cleared
    assert.strictEqual(db.length(), 0);
    assert.ok(db.isEmpty());
  });

  it('DataBuffer.getBytes – throws when internal data lacks slice()', function () {
    const db = newBuffer();
    // Replace internal data with a plain object lacking slice()
    db.data = { bogus: true };
    assert.throws(() => {
      db.getBytes(); // undefined count triggers slice()
    }, TypeError);
  });

  it('DataBuffer.getBytes – throws when count is a Symbol', function () {
    const db = newBuffer();
    db.putByte(0x00);
    const sym = Symbol('test');
    assert.throws(() => {
      db.getBytes(sym);
    }, TypeError);
  });

  it('DataBuffer.getBytes – throws when count object\'s valueOf throws', function () {
    const db = newBuffer();
    db.putByte(0x00);
    const badObj = {
      valueOf: () => { throw new Error('valueOf failure'); }
    };
    assert.throws(() => {
      db.getBytes(badObj);
    }, /valueOf failure/);
  });
});
