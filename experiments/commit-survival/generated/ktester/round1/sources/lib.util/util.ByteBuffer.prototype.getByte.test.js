const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getByte', function () {
  let buffer;

  // Runs once before all tests in this block
  before(function () {
    // No global setup needed for this suite
  });

  // Runs before each test case
  beforeEach(function () {
    // Initialise a fresh ByteBuffer with known content.
    // The string 'ABC' corresponds to bytes [65, 66, 67].
    buffer = new node_forge.util.ByteBuffer('ABC');
  });

  // Runs after each test case
  afterEach(function () {
    // Explicitly clear the buffer to ensure no side‑effects.
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No teardown required.
  });

  it('should return the correct byte value and advance the read pointer', function () {
    // First byte
    const b1 = buffer.getByte();
    assert.strictEqual(b1, 65, 'First byte should be 65 (\'A\')');
    // Second byte
    const b2 = buffer.getByte();
    assert.strictEqual(b2, 66, 'Second byte should be 66 (\'B\')');
    // Third byte
    const b3 = buffer.getByte();
    assert.strictEqual(b3, 67, 'Third byte should be 67 (\'C\')');
    // After reading all bytes, the internal read pointer should be at the end
    assert.strictEqual(buffer.read, 3, 'Read pointer should be at position 3');
  });

  it('should return NaN when reading beyond the buffer length', function () {
    // Exhaust the buffer
    buffer.getByte(); // 65
    buffer.getByte(); // 66
    buffer.getByte(); // 67
    // Now the buffer is empty; reading again should give NaN
    const beyond = buffer.getByte();
    assert.ok(Number.isNaN(beyond), 'Reading past the end should return NaN');
  });

  it('should affect length() correctly as bytes are consumed', function () {
    // Initial length should be 3
    assert.strictEqual(buffer.length(), 3, 'Initial length should be 3');
    // Consume one byte
    buffer.getByte();
    assert.strictEqual(buffer.length(), 2, 'Length after one read should be 2');
    // Consume another byte
    buffer.getByte();
    assert.strictEqual(buffer.length(), 1, 'Length after two reads should be 1');
    // Consume the last byte
    buffer.getByte();
    assert.strictEqual(buffer.length(), 0, 'Length after all reads should be 0');
  });
});
