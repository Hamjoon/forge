const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.fillWithByte', function () {
  // the buffer instance used in each test
  let buf;

  // Runs once before the whole suite
  before(function () {
    // No global setup needed for node-forge
  });

  // Runs before each test – create a fresh ByteBuffer (the object that actually
  // implements fillWithByte in the current node‑forge release)
  beforeEach(function () {
    // `createBuffer` returns a ByteBuffer which has the required methods.
    buf = node_forge.util.createBuffer();
  });

  // Runs after each test – ensure the buffer reference is cleared
  afterEach(function () {
    buf = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown needed
  });

  it('should return the same buffer instance (chainable)', function () {
    const ret = buf.fillWithByte(0xFF, 3);
    assert.strictEqual(ret, buf, 'fillWithByte should return the buffer itself');
  });

  it('should increase the length of the buffer by n bytes', function () {
    assert.strictEqual(buf.length(), 0, 'initial length should be 0');
    buf.fillWithByte(0xAA, 5);
    assert.strictEqual(buf.length(), 5, 'length should be increased by 5');
  });

  it('should write the correct number of bytes (value is written correctly)', function () {
    // The method should write the supplied byte value repeatedly.
    buf.fillWithByte(0xAB, 4);
    for (let i = 0; i < 4; ++i) {
      const byte = buf.getByte(); // advances the read pointer
      assert.strictEqual(byte, 0xAB, `byte ${i} should be 0xAB`);
    }
    // After reading all bytes, the buffer should be empty
    assert.strictEqual(buf.isEmpty(), true, 'buffer should be empty after reading all bytes');
  });

  it('should handle n = 0 without changing the buffer', function () {
    buf.putByte(0x01); // put a known byte first
    const beforeLen = buf.length();
    buf.fillWithByte(0xFF, 0);
    assert.strictEqual(buf.length(), beforeLen, 'length should stay the same when n is 0');
    // The original byte should still be present
    const first = buf.getByte();
    assert.strictEqual(first, 0x01, 'original byte should be unchanged');
  });

  it('should be usable in a chain with other buffer methods', function () {
    // Chain fillWithByte -> putByte -> getByte
    const result = buf
      .fillWithByte(0x55, 2)   // write two 0x55 bytes
      .putByte(0x99)           // write a real byte
      .getByte();              // read the first byte (which is 0x55)

    assert.strictEqual(result, 0x55, 'first byte read after chaining should be 0x55');
    // Verify the remaining bytes
    assert.strictEqual(buf.getByte(), 0x55, 'second byte should also be 0x55');
    assert.strictEqual(buf.getByte(), 0x99, 'third byte should be the value written by putByte');
    assert.strictEqual(buf.isEmpty(), true, 'buffer should be empty after reading all bytes');
  });
});
