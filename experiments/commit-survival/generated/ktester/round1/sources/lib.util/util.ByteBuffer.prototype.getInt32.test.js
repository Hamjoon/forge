const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt32', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup needed
  });

  // Runs before each test – create a fresh ByteBuffer instance
  beforeEach(function () {
    // Use the factory to get a ByteBuffer (alias of ByteStringBuffer)
    buffer = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should read a 32‑bit big‑endian integer correctly', function () {
    // Put known bytes: 0x01 0x02 0x03 0x04
    buffer.putBytes(String.fromCharCode(0x01, 0x02, 0x03, 0x04));

    // getInt32 should return 0x01020304 = 16909060
    const result = buffer.getInt32();
    assert.strictEqual(result, 0x01020304);
    // read pointer must have advanced by 4
    assert.strictEqual(buffer.read, 4);
  });

  it('should correctly handle multiple reads sequentially (signed/unsigned mix)', function () {
    // Sequence: [0xAA,0xBB,0xCC,0xDD, 0x11,0x22,0x33,0x44]
    const bytes = String.fromCharCode(
      0xAA, 0xBB, 0xCC, 0xDD,
      0x11, 0x22, 0x33, 0x44
    );
    buffer.putBytes(bytes);

    // First integer – interpreted as signed 32‑bit, so it is negative
    const first = buffer.getInt32();
    assert.strictEqual(first, -1430532899); // 0xAABBCCDD as signed
    assert.strictEqual(buffer.read, 4);

    // Second integer – positive value fits in signed range
    const second = buffer.getInt32();
    assert.strictEqual(second, 0x11223344);
    assert.strictEqual(buffer.read, 8);
  });

  it('should treat missing bytes as 0 and still advance the read pointer', function () {
    // Only three bytes: 0x01, 0x02, 0x03
    buffer.putBytes(String.fromCharCode(0x01, 0x02, 0x03));

    const result = buffer.getInt32();
    // Missing fourth byte is treated as 0 → 0x01020300 = 16909056
    assert.strictEqual(result, 0x01020300);
    // Even though only three bytes existed, the method advances by 4
    assert.strictEqual(buffer.read, 4);
  });

  it('should treat missing bytes as 0 when only two bytes are present', function () {
    // Only two bytes: 0x01, 0x02
    buffer.putBytes(String.fromCharCode(0x01, 0x02));

    const result = buffer.getInt32();
    // Expected: 0x01020000 = 16909056
    assert.strictEqual(result, 0x01020000);
    // The method still advances by 4
    assert.strictEqual(buffer.read, 4);
  });

  it('should throw a TypeError when internal data is not a string', function () {
    // Initialise the buffer with a single byte so the object is not empty
    buffer.putBytes(String.fromCharCode(0x00));

    // Corrupt the internal representation
    buffer.data = null;

    assert.throws(() => {
      buffer.getInt32();
    }, TypeError);
  });
});
