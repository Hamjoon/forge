const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('util.ByteBuffer.prototype.setAt', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup needed for this suite
  });

  // Runs before each test – create a fresh buffer each time
  beforeEach(function () {
    // ByteBuffer is an alias for ByteStringBuffer; use the public factory
    buffer = node_forge.util.createBuffer('abcd'); // bytes: 0x61 0x62 0x63 0x64
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should replace a byte at the given index and return the buffer', function () {
    // replace the second byte (index 1) with 0xFF
    const ret = buffer.setAt(1, 0xFF);
    // verify chaining (setAt returns the same buffer)
    assert.strictEqual(ret, buffer, 'setAt should return the buffer itself');

    // Expected data: 0x61 0xFF 0x63 0x64
    const expected = String.fromCharCode(0x61) +
                     String.fromCharCode(0xFF) +
                     String.fromCharCode(0x63) +
                     String.fromCharCode(0x64);

    // getBytes reads the remaining data (the whole buffer because read=0)
    assert.strictEqual(buffer.getBytes(), expected);
  });

  it('should respect the current read pointer when replacing a byte', function () {
    // Consume the first byte so read pointer becomes 1
    const first = buffer.getByte(); // 0x61 ('a')
    assert.strictEqual(first, 0x61);

    // Now replace the byte at logical index 0 (which is the second byte in the original data)
    buffer.setAt(0, 0x41); // replace 'b' (0x62) with 'A' (0x41)

    // The next byte read should be the newly set byte (0x41)
    const next = buffer.getByte();
    assert.strictEqual(next, 0x41);

    // The remaining bytes should be the untouched tail ('c','d')
    const remaining = buffer.getBytes(); // reads the rest after the second getByte()
    const expectedTail = String.fromCharCode(0x63) + String.fromCharCode(0x64);
    assert.strictEqual(remaining, expectedTail);
  });

  it('should correctly handle setting the first and last bytes', function () {
    // Set first byte (index 0) to 0x30 ('0')
    buffer.setAt(0, 0x30);
    // Set last byte (index length-1) to 0x39 ('9')
    buffer.setAt(buffer.length() - 1, 0x39);

    const expected = String.fromCharCode(0x30) + // '0'
                     String.fromCharCode(0x62) + // original 'b'
                     String.fromCharCode(0x63) + // original 'c'
                     String.fromCharCode(0x39);  // '9'

    assert.strictEqual(buffer.getBytes(), expected);
  });

  it('basic replacement', function () {
    const cases = [
      // replace 'B' (0x42) with 'Z' (0x5A) → "AZC"
      { i: 1, b: 90, init: 'ABC', expected: 'AZC' },
      // replace first byte with null byte → "\0BC"
      { i: 0, b: 0, init: 'ABC', expected: '\u0000BC' },
      // replace last byte with 'z' (0x7A) → "ABz"
      { i: 2, b: 122, init: 'ABC', expected: 'ABz' }
    ];

    cases.forEach(({ i, b, init, expected }) => {
      const buf = forge.util.createBuffer(init);
      const ret = buf.setAt(i, b);
      // chainability
      assert.strictEqual(ret, buf, 'setAt should return the same buffer');
      // whole buffer content after replacement
      assert.strictEqual(buf.getBytes(), expected);
    });
  });

  it('with read pointer offset', function () {
    const cases = [
      // after reading 1 byte, setAt(1,48) replaces the third character;
      // getBytes reads from the current read pointer (position 1), so the result is "2045"
      { i: 1, b: 48, readCalls: 1, init: '12345', expected: '2045' },
      // after reading 2 bytes, setAt(0,65) replaces the third character (relative to the read pointer);
      // getBytes reads from the current read pointer (position 2), so the result is "A45"
      { i: 0, b: 65, readCalls: 2, init: '12345', expected: 'A45' }
    ];

    cases.forEach(({ i, b, readCalls, init, expected }) => {
      const buf = forge.util.createBuffer(init);
      for (let c = 0; c < readCalls; ++c) {
        buf.getByte(); // advance read pointer
      }
      const ret = buf.setAt(i, b);
      assert.strictEqual(ret, buf);
      // `getBytes()` reads from the current read pointer onward
      assert.strictEqual(buf.getBytes(), expected);
    });
  });

  it('out of bounds handling', function () {
    const cases = [
      // i == length → append
      { i: 3, b: 49, init: 'XYZ', expected: 'XYZ1' },
      // i > length → also append (substr returns whole string)
      { i: 5, b: 49, init: 'XYZ', expected: 'XYZ1' },
      // negative i → prepend
      { i: -1, b: 68, init: 'ABC', expected: 'DABC' }
    ];

    cases.forEach(({ i, b, init, expected }) => {
      const buf = forge.util.createBuffer(init);
      const ret = buf.setAt(i, b);
      assert.strictEqual(ret, buf);
      assert.strictEqual(buf.getBytes(), expected);
    });
  });

  it('chainability', function () {
    const buf = forge.util.createBuffer('ABC');
    const ret = buf.setAt(0, 70); // 0x46 = 'F'
    assert.strictEqual(ret, buf);
  });

  it('throws when internal data is null', function () {
    const buf = forge.util.createBuffer('ABC');
    buf.data = null;
    assert.throws(() => buf.setAt(0, 65), TypeError);
  });

  it('throws when internal data is an object', function () {
    const buf = forge.util.createBuffer('ABC');
    buf.data = {}; // no `substr` method
    assert.throws(() => buf.setAt(1, 66), TypeError);
  });

  it('throws when internal data is undefined', function () {
    const buf = forge.util.createBuffer('ABC');
    delete buf.data;
    assert.throws(() => buf.setAt(2, 67), TypeError);
  });

  it('does not throw when byte argument is not convertible to a number', function () {
    const buf = forge.util.createBuffer('ABC');
    // Passing an object results in NaN which `String.fromCharCode` treats as 0
    const ret = buf.setAt(0, {});
    assert.strictEqual(ret, buf);
    // The first byte should now be the null character
    assert.strictEqual(buf.getByte(), 0);
    // The remaining bytes should be the original 'BC'
    assert.strictEqual(buf.getBytes(), 'BC');
  });

  it('throws when index is NaN and data is not a string', function () {
    const buf = forge.util.createBuffer('ABC');
    buf.data = null; // ensure `substr` will be called on non‑string
    assert.throws(() => buf.setAt(NaN, 68), TypeError);
  });
});
