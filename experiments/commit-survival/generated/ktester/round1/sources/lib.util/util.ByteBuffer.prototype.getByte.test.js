const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getByte', function () {
  let bufString;
  let bufArray;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test case
  beforeEach(function () {
    // Buffer created from a plain string (binary encoded)
    bufString = new node_forge.util.ByteBuffer('abc'); // 'a' = 97, 'b' = 98, 'c' = 99

    // Buffer created from an ArrayBuffer / Uint8Array
    const uint8 = new Uint8Array([1, 2, 3, 255]);
    bufArray = new node_forge.util.ByteBuffer(uint8);
  });

  // Runs after each test case
  afterEach(function () {
    // Explicitly clear buffers to avoid side‑effects (not strictly needed)
    if (bufString && typeof bufString.clear === 'function') {
      bufString.clear();
    }
    if (bufArray && typeof bufArray.clear === 'function') {
      bufArray.clear();
    }
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return bytes sequentially from a string buffer and advance the read pointer', function () {
    // First byte
    assert.strictEqual(bufString.getByte(), 97); // 'a'
    assert.strictEqual(bufString.read, 1);

    // Second byte
    assert.strictEqual(bufString.getByte(), 98); // 'b'
    assert.strictEqual(bufString.read, 2);

    // Third byte
    assert.strictEqual(bufString.getByte(), 99); // 'c'
    assert.strictEqual(bufString.read, 3);
  });

  it('should return NaN when reading past the end of a string buffer', function () {
    // Exhaust the buffer
    bufString.getByte(); // 97
    bufString.getByte(); // 98
    bufString.getByte(); // 99

    // Now out of range
    const outOfRange = bufString.getByte();
    assert.ok(Number.isNaN(outOfRange), 'Expected NaN when reading past end of buffer');
    // Read pointer should have been incremented even though value is NaN
    assert.strictEqual(bufString.read, 4);
  });

  it('should correctly read bytes from an ArrayBuffer/Uint8Array source', function () {
    // Expected sequence: 1, 2, 3, 255
    assert.strictEqual(bufArray.getByte(), 1);
    assert.strictEqual(bufArray.read, 1);

    assert.strictEqual(bufArray.getByte(), 2);
    assert.strictEqual(bufArray.read, 2);

    assert.strictEqual(bufArray.getByte(), 3);
    assert.strictEqual(bufArray.read, 3);

    assert.strictEqual(bufArray.getByte(), 255);
    assert.strictEqual(bufArray.read, 4);
  });

  it('should return NaN when reading past the end of an ArrayBuffer/Uint8Array buffer', function () {
    // Exhaust the buffer
    bufArray.getByte(); // 1
    bufArray.getByte(); // 2
    bufArray.getByte(); // 3
    bufArray.getByte(); // 255

    const outOfRange = bufArray.getByte();
    assert.ok(Number.isNaN(outOfRange), 'Expected NaN when reading past end of buffer');
    assert.strictEqual(bufArray.read, 5);
  });
});
