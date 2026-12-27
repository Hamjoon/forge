const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.last', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required for node-forge
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return the last byte after putByte calls', function () {
    buffer.putByte(0x01).putByte(0xFF).putByte(0x7A);
    // 0x7A == 122 decimal
    assert.strictEqual(buffer.last(), 0x7A);
  });

  it('should return the last byte after putBytes with a string', function () {
    // 'A' = 65, 'B' = 66, 'C' = 67
    buffer.putBytes('ABC');
    assert.strictEqual(buffer.last(), 67);
  });

  it('should return the last byte after mixed put operations', function () {
    buffer.putByte(0x10);
    buffer.putBytes('xy'); // 'x' = 120, 'y' = 121
    buffer.putInt16(0xABCD); // writes 0xAB then 0xCD
    // Buffer now ends with 0xCD (205)
    assert.strictEqual(buffer.last(), 0xCD);
  });

  it('should throw when called on an empty buffer', function () {
    // The buffer is freshly created and empty.
    // The implementation accesses this.write - 1, which is -1,
    // causing DataView to throw a RangeError.
    assert.throws(() => {
      buffer.last();
    }, /RangeError|index out of range|invalid|negative/);
  });

  it('should reflect changes after truncating the buffer', function () {
    buffer.putBytes('hello'); // last byte is 'o' (111)
    assert.strictEqual(buffer.last(), 111);
    // Remove the last two bytes by truncating
    buffer.truncate(2);
    // Now the last byte should be 'l' (108)
    assert.strictEqual(buffer.last(), 108);
  });
});
