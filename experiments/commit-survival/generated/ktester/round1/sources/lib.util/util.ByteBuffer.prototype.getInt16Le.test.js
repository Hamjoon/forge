const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt16Le', function () {
  let buf;

  // Runs once before the entire suite
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create a fresh ByteBuffer instance
  beforeEach(function () {
    // ByteBuffer is an alias for ByteStringBuffer; instantiate via the exported class
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after the entire suite
  after(function () {
    // No global teardown required
  });

  it('should read a single uint16 little‑endian value correctly', function () {
    // 0x1234 in little‑endian is bytes 0x34, 0x12
    buf.putInt16Le(0x1234);
    const val = buf.getInt16Le();
    assert.strictEqual(val, 0x1234, 'Value read should match the value written');
    // read pointer should have advanced by 2 bytes
    assert.strictEqual(buf.read, 2, 'Read pointer should advance by 2 after getInt16Le');
  });

  it('should read multiple uint16 values in sequence', function () {
    // Write two values: 0x0102 and 0x0304
    // Little‑endian byte order: [0x02,0x01, 0x04,0x03]
    buf.putInt16Le(0x0102);
    buf.putInt16Le(0x0304);

    const first = buf.getInt16Le();
    const second = buf.getInt16Le();

    assert.strictEqual(first, 0x0102, 'First value should be 0x0102');
    assert.strictEqual(second, 0x0304, 'Second value should be 0x0304');
    // After two reads, pointer should be at 4
    assert.strictEqual(buf.read, 4, 'Read pointer should be 4 after two reads');
  });

  it('should return 0 when reading beyond available bytes', function () {
    // When the buffer is empty, getInt16Le returns 0 (as per node‑forge implementation)
    const emptyRead = buf.getInt16Le();
    assert.strictEqual(emptyRead, 0, 'Reading from an empty buffer should yield 0');

    // Write only one byte and attempt to read a uint16 – still yields 0
    buf.putByte(0xFF);
    const insufficientRead = buf.getInt16Le();
    assert.strictEqual(insufficientRead, 0, 'Reading with insufficient bytes should yield 0');
  });

  it('should throw TypeError when internal data is null', function () {
    // Corrupt the buffer
    buf.data = null;
    assert.throws(() => {
      buf.getInt16Le();
    }, TypeError, 'Calling getInt16Le with null data should throw TypeError');
  });

  it('should throw TypeError when internal data is not a string', function () {
    // Replace data with a plain object
    buf.data = {};
    assert.throws(() => {
      buf.getInt16Le();
    }, TypeError, 'Calling getInt16Le with non‑string data should throw TypeError');
  });

  it('should throw TypeError when called with an invalid this context', function () {
    // Invoke the prototype method with a plain object as `this`
    assert.throws(() => {
      node_forge.util.ByteStringBuffer.prototype.getInt16Le.call({});
    }, TypeError, 'Calling getInt16Le with wrong this should throw TypeError');
  });
});
