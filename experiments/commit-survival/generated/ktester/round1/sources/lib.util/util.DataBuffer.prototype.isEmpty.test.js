const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.isEmpty', function () {
  let buffer;

  // Create a fresh DataBuffer instance before each test
  beforeEach(function () {
    buffer = new forge.util.DataBuffer();
  });

  // Clean up after each test
  afterEach(function () {
    buffer = null;
  });

  it('should return true for a newly created buffer', function () {
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should return false after adding a single byte', function () {
    buffer.putByte(0x01);
    assert.strictEqual(buffer.isEmpty(), false);
  });

  it('should return true after reading the only byte that was added', function () {
    buffer.putByte(0x02);
    buffer.getByte(); // consume the byte
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should return true after clearing a non‑empty buffer', function () {
    buffer.putByte(0x03);
    buffer.clear();
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should become empty after reading the only byte that was added (different value)', function () {
    buffer.putByte(0x7A);
    buffer.getByte();
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should become empty after clearing a non‑empty buffer (different value)', function () {
    buffer.putByte(0x7B);
    buffer.clear();
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should become empty after truncating all bytes', function () {
    buffer.putByte(0x01);
    buffer.putByte(0x02);
    // Truncate exactly the number of bytes currently stored.
    buffer.truncate(buffer.length());
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should stay empty after compacting an already empty buffer', function () {
    // Buffer is empty at this point (created in beforeEach).
    buffer.compact();
    assert.strictEqual(buffer.isEmpty(), true);
  });
});
