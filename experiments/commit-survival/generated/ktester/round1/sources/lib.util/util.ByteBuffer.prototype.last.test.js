const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('util.ByteBuffer.prototype.last', function () {
  // No global setup needed for this suite
  before(function () {
    // nothing to do before the whole suite runs
  });

  beforeEach(function () {
    // nothing to do before each test
  });

  afterEach(function () {
    // nothing to do after each test
  });

  after(function () {
    // nothing to do after the whole suite finishes
  });

  it('should return NaN for an empty buffer', function () {
    // Create an empty ByteBuffer
    const buf = new node_forge.util.ByteBuffer();
    // The underlying data string is empty, so charCodeAt returns NaN
    const last = buf.last();
    assert.ok(Number.isNaN(last), 'last() on empty buffer should be NaN');
  });

  it('should return the correct byte value for a buffer created from a binary string', function () {
    // Binary string where each character is a byte (0x00, 0x01, 0xFF)
    const binaryStr = String.fromCharCode(0x00, 0x01, 0xFF);
    const buf = new node_forge.util.ByteBuffer(binaryStr);
    const last = buf.last();
    assert.strictEqual(last, 0xFF, 'last() should return 255 for the last byte');
  });

  it('should return the correct value after using putByte', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putByte(0x12).putByte(0x34).putByte(0xAB);
    const last = buf.last();
    assert.strictEqual(last, 0xAB, 'last() should reflect the most recently put byte');
  });

  it('should return the correct value after using putBytes', function () {
    const buf = new node_forge.util.ByteBuffer();
    // Put a string of three bytes
    const bytes = String.fromCharCode(0x10, 0x20, 0x30);
    buf.putBytes(bytes);
    const last = buf.last();
    assert.strictEqual(last, 0x30, 'last() should be the last byte of the string added via putBytes');
  });

  it('should work correctly after truncating the buffer', function () {
    const buf = new node_forge.util.ByteBuffer();
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03, 0x04));
    // Remove the last two bytes
    buf.truncate(2);
    const last = buf.last();
    assert.strictEqual(last, 0x02, 'last() should reflect the new last byte after truncate');
  });

  it('should correctly handle buffers created from an array of bytes via createBuffer', function () {
    // createBuffer expects a binary string; we can use util.encodeUtf8 for text,
    // but for raw bytes we just pass the binary string directly.
    const raw = String.fromCharCode(0xAA, 0xBB, 0xCC);
    const buf = node_forge.util.createBuffer(raw);
    const last = buf.last();
    assert.strictEqual(last, 0xCC, 'last() should return the last byte of a buffer created via createBuffer');
  });

    it('ByteStringBuffer.last - empty buffer', function () {
        const buf = new forge.util.ByteBuffer(); // empty
        const last = buf.last();
        assert.ok(Number.isNaN(last), 'last() on empty buffer should be NaN');
      });

    it('ByteStringBuffer.last - initialized with string', function () {
        const buf = new forge.util.ByteBuffer('ABC');
        const last = buf.last();
        assert.strictEqual(last, 67, 'last() should return charCode of "C" (67)');
      });

    it('ByteStringBuffer.last - after putByte', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(0x01);
        const last = buf.last();
        assert.strictEqual(last, 1, 'last() should be 1 after putByte(0x01)');
      });

    it('ByteStringBuffer.last - after putBytes', function () {
        const buf = new forge.util.ByteBuffer();
        const bytes = String.fromCharCode(0x00, 0xFF);
        buf.putBytes(bytes);
        const last = buf.last();
        assert.strictEqual(last, 255, 'last() should be 255 after putBytes("\\x00\\xFF")');
      });

    it('ByteStringBuffer.last - read pointer does not affect result', function () {
        const buf = new forge.util.ByteBuffer('AB');
        buf.getByte(); // consume 'A'
        const last = buf.last();
        assert.strictEqual(last, 66, 'last() should still be 66 (charCode of "B")');
      });

    it('ByteStringBuffer.last - after truncate', function () {
        const buf = new forge.util.ByteBuffer('ABCD');
        buf.truncate(2); // remove 'C' and 'D'
        const last = buf.last();
        assert.strictEqual(last, 66, 'last() should be 66 (charCode of "B") after truncate');
      });

    it('ByteStringBuffer.last - after clear', function () {
        const buf = new forge.util.ByteBuffer('any');
        buf.clear();
        const last = buf.last();
        assert.ok(Number.isNaN(last), 'last() after clear should be NaN');
      });

    it('ByteStringBuffer.last - non‑ASCII byte value', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(0x80);
        const last = buf.last();
        assert.strictEqual(last, 128, 'last() should be 128 for byte 0x80');
      });

    it('ByteStringBuffer.last - after setAt modifies last byte', function () {
        const buf = new forge.util.ByteBuffer('AB');
        buf.setAt(1, 0x55); // replace 'B' with 0x55 (85)
        const last = buf.last();
        assert.strictEqual(last, 85, 'last() should reflect the new last byte 0x55 (85)');
      });

    it('ByteStringBuffer.last - after setAt on non‑last index', function () {
        const buf = new forge.util.ByteBuffer('ABC');
        buf.setAt(0, 0x11);
        const last = buf.last();
        assert.strictEqual(last, 67, 'last() should remain 67 (charCode of "C")');
      });

    it('ByteStringBuffer.last - after multiple putByte calls', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(10).putByte(20).putByte(30);
        const last = buf.last();
        assert.strictEqual(last, 30, 'last() should be the last inserted byte 30');
      });

    it('ByteStringBuffer.last - after putByte with value 0', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(0);
        const last = buf.last();
        assert.strictEqual(last, 0, 'last() should be 0');
      });

    it('ByteStringBuffer.last - after putByte with value 255', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(255);
        const last = buf.last();
        assert.strictEqual(last, 255, 'last() should be 255');
      });

    it('ByteStringBuffer.last - after putByte with out‑of‑range positive value', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(300);
        const last = buf.last();
        assert.strictEqual(last, 300, 'last() should be 300 (Unicode code point)');
      });

    it('ByteStringBuffer.last - after putByte with negative value', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putByte(-1);
        const last = buf.last();
        assert.strictEqual(last, 65535, 'last() should be 65535 for putByte(-1)');
      });

    it('ByteStringBuffer.last - after putBytes with empty string', function () {
        const buf = new forge.util.ByteBuffer();
        buf.putBytes('');
        const last = buf.last();
        assert.ok(Number.isNaN(last), 'last() should be NaN after putting empty string');
      });

    it('ByteStringBuffer.last - after partial getBytes does not affect last', function () {
        const buf = new forge.util.ByteBuffer('ABC');
        buf.getBytes(2); // consumes "AB"
        const last = buf.last();
        assert.strictEqual(last, 67, 'last() should still be 67 (charCode of "C")');
      });

    it('ByteStringBuffer.last - after full getBytes clears buffer', function () {
        const buf = new forge.util.ByteBuffer('AB');
        buf.getBytes(); // reads all and clears
        const last = buf.last();
        assert.ok(Number.isNaN(last), 'last() should be NaN after full getBytes');
      });

    it('ByteStringBuffer.last - after copy returns same value', function () {
        const buf = new forge.util.ByteBuffer('XYZ');
        const copy = buf.copy();
        const last = copy.last();
        assert.strictEqual(last, 90, 'copy.last() should be 90 (charCode of "Z")');
      });

    it('ByteStringBuffer.last - after truncate beyond length results in empty buffer', function () {
        const buf = new forge.util.ByteBuffer('AB');
        buf.truncate(5); // more than length
        const last = buf.last();
        assert.ok(Number.isNaN(last), 'last() should be NaN after over‑truncate');
      });

    it('ByteStringBuffer.last - initialized with Uint8Array', function () {
        const arr = new Uint8Array([0x41, 0x42]); // "AB"
        const buf = new forge.util.ByteBuffer(arr);
        const last = buf.last();
        assert.strictEqual(last, 66, 'last() should be 66 (charCode of "B")');
      });

    it('ByteStringBuffer.last - initialized with ArrayBuffer', function () {
        const ab = new ArrayBuffer(2);
        const view = new Uint8Array(ab);
        view[0] = 0x01;
        view[1] = 0x02;
        const buf = new forge.util.ByteBuffer(ab);
        const last = buf.last();
        assert.strictEqual(last, 2, 'last() should be 2');
      });

    it('ByteStringBuffer.last - initialized from another ByteStringBuffer', function () {
        const src = new forge.util.ByteBuffer('HI');
        const buf = new forge.util.ByteBuffer(src);
        const last = buf.last();
        assert.strictEqual(last, 73, 'last() should be 73 (charCode of "I")');
      });

    it('ByteStringBuffer.last - after compact does not change last', function () {
        const buf = new forge.util.ByteBuffer('ABC');
        buf.getByte(); // advance read pointer
        buf.compact(); // remove consumed bytes
        const last = buf.last();
        assert.strictEqual(last, 67, 'last() should remain 67 after compact');
      });

    it('ByteStringBuffer.last - data is null', function () {
        const buf = new forge.util.ByteBuffer();
        buf.data = null;
        assert.throws(() => buf.last(), TypeError, 'Calling last() with data null should throw TypeError');
      });

    it('ByteStringBuffer.last - data is undefined', function () {
        const buf = new forge.util.ByteBuffer();
        buf.data = undefined;
        assert.throws(() => buf.last(), TypeError, 'Calling last() with data undefined should throw TypeError');
      });

    it('ByteStringBuffer.last - data is a number', function () {
        const buf = new forge.util.ByteBuffer();
        buf.data = 123;
        assert.throws(() => buf.last(), TypeError, 'Calling last() with numeric data should throw TypeError');
      });

    it('ByteStringBuffer.last - called with wrong this context', function () {
        const lastFn = forge.util.ByteStringBuffer.prototype.last;
        assert.throws(() => lastFn.call({}), TypeError, 'Calling last() with wrong context should throw TypeError');
      });
});
