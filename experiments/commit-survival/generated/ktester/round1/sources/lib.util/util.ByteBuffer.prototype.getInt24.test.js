const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt24', function () {
  // The buffer instance used in each test
  let buf;

  // Runs once before the whole suite
  before(function () {
    // No global setup required
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh ByteBuffer for isolation
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer (good practice, though a new instance
    // is created for every test)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No teardown needed
  });

  it('should correctly read a 24‑bit integer after writing it', function () {
    const value = 0x123456; // 1193046 decimal
    buf.putInt24(value);
    const read = buf.getInt24();
    assert.strictEqual(read, value);
  });

  it('should read the maximum 24‑bit value (0xFFFFFF)', function () {
    const max = 0xFFFFFF; // 16777215 decimal
    buf.putInt24(max);
    const read = buf.getInt24();
    assert.strictEqual(read, max);
  });

  it('should read multiple 24‑bit integers in the order they were written', function () {
    const values = [0x010203, 0xAABBCC, 0xFFFFFF];
    values.forEach(v => buf.putInt24(v));

    const readValues = values.map(() => buf.getInt24());
    assert.deepStrictEqual(readValues, values);
  });

  it('should advance the read pointer after each getInt24 call', function () {
    const first = 0x112233;
    const second = 0x445566;
    buf.putInt24(first).putInt24(second);

    // After reading the first value, the internal read offset should have moved
    const readFirst = buf.getInt24();
    assert.strictEqual(readFirst, first);

    // The second call should return the second value
    const readSecond = buf.getInt24();
    assert.strictEqual(readSecond, second);
  });

  it('should return 0 when reading from an empty buffer', function () {
    const emptyRead = buf.getInt24();
    assert.strictEqual(emptyRead, 0);
  });

  it('should return 0 after writing the integer 0 and advance the pointer', function () {
    // Write a 24‑bit zero
    buf.putInt24(0);
    const read = buf.getInt24();
    assert.strictEqual(read, 0, 'getInt24 should return 0 for a stored zero');
    // After a single getInt24 call the read pointer should have moved by 3 bytes
    assert.strictEqual(buf.read, 3, 'read pointer should have moved by 3 bytes after the call');
  });

  it('should coerce missing bytes to 0 and advance the pointer when buffer has insufficient data', function () {
    // Put only two bytes
    buf.putByte(0xAA).putByte(0xBB);
    const read = buf.getInt24();
    // With only two bytes present, the missing least‑significant byte is treated as 0,
    // yielding 0xAABB00 (decimal 11188992)
    assert.strictEqual(read, 0xAABB00, 'getInt24 should coerce missing bytes to 0');
    // The method always increments read by 3, even if data is missing
    assert.strictEqual(buf.read, 3, 'read pointer should be 3 after insufficient read');
  });

  it('should throw TypeError when internal data is not a string', function () {
    // Manually corrupt the internal data representation
    buf.data = { not: 'a string' };
    assert.throws(
      () => buf.getInt24(),
      TypeError,
      'Calling getInt24 on a non‑string data property should throw TypeError'
    );
  });

  it('should throw TypeError when called with an invalid `this` context', function () {
    const fn = node_forge.util.ByteStringBuffer.prototype.getInt24;
    // Call the method with a plain object that lacks a proper `data` string
    assert.throws(
      () => fn.call({}),
      TypeError,
      'Calling getInt24 with an invalid this should throw TypeError'
    );
  });
});
