const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putBuffer', function () {
  let src;
  let dest;

  beforeEach(function () {
    // Use forge's factory to create proper DataBuffer instances
    src = node_forge.util.createBuffer();
    dest = node_forge.util.createBuffer();
  });

  afterEach(function () {
    src = null;
    dest = null;
  });

  it('should copy bytes from source buffer to destination buffer', function () {
    // populate source buffer with known bytes
    src.putByte(0x01).putByte(0x02).putByte(0xFF);
    const expected = src.bytes(); // capture before the operation

    // perform the putBuffer operation
    dest.putBuffer(src);

    // destination should now contain the same bytes
    assert.deepStrictEqual(dest.bytes(), expected, 'Destination buffer does not contain expected bytes');

    // source buffer should be cleared
    assert.strictEqual(src.length(), 0, 'Source buffer length should be 0 after clear');
    assert.strictEqual(src.read, 0, 'Source buffer read pointer should be reset');
    assert.strictEqual(src.write, 0, 'Source buffer write pointer should be reset');
  });

  it('should return the destination buffer for chaining', function () {
    src.putByte(0xAA);
    const returnVal = dest.putBuffer(src);
    assert.strictEqual(returnVal, dest, 'putBuffer should return the destination buffer (this)');
  });

  it('should handle empty source buffer gracefully', function () {
    // source is empty; putBuffer should be a no‑op but still clear (no error)
    dest.putByte(0x55); // give destination some initial data
    const before = dest.bytes();

    dest.putBuffer(src); // src is empty

    // destination data should be unchanged
    assert.deepStrictEqual(dest.bytes(), before, 'Destination buffer should remain unchanged when source is empty');
    // source remains empty
    assert.strictEqual(src.length(), 0, 'Source buffer should still be empty');
  });
});
