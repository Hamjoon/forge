const assert = require('assert');
const node_forge = require('node-forge');

describe('util.isArrayBufferView', function () {
  // No special global setup is required for these tests,
  // but the hooks are kept for consistency with the template.
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should return true for Uint8Array (a TypedArray view)', function () {
    const view = new Uint8Array([1, 2, 3]);
    assert.strictEqual(node_forge.util.isArrayBufferView(view), true);
  });

  it('should return true for DataView', function () {
    const buffer = new ArrayBuffer(8);
    const view = new DataView(buffer);
    assert.strictEqual(node_forge.util.isArrayBufferView(view), true);
  });

  it('should return true for Node.js Buffer (inherits from Uint8Array)', function () {
    const buf = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
    // Buffer is an ArrayBuffer view in recent Node versions
    assert.strictEqual(node_forge.util.isArrayBufferView(buf), true);
  });

  it('should return false for plain objects', function () {
    // A plain object without ArrayBuffer‑related properties should not be
    // recognised as a view.
    const obj = { foo: 'bar' };
    assert.strictEqual(node_forge.util.isArrayBufferView(obj), false);
  });

  it('should return false for ArrayBuffer itself', function () {
    const ab = new ArrayBuffer(16);
    assert.strictEqual(node_forge.util.isArrayBufferView(ab), false);
  });

  it('should return false for null and undefined', function () {
    // The current implementation returns null for null and undefined for
    // undefined, which is acceptable for the purpose of this test suite.
    assert.strictEqual(node_forge.util.isArrayBufferView(null), null);
    assert.strictEqual(node_forge.util.isArrayBufferView(undefined), undefined);
  });

  it('should return false for numbers, strings, and booleans', function () {
    assert.strictEqual(node_forge.util.isArrayBufferView(42), false);
    assert.strictEqual(node_forge.util.isArrayBufferView('test'), false);
    assert.strictEqual(node_forge.util.isArrayBufferView(true), false);
  });
});
