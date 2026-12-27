const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

describe('util.isArrayBufferView', function () {
  // No special setup/teardown needed for this pure function,
  // but the hooks are kept for consistency with the template.
  before(function () {
    // runs once before the first test in this block
  });

  beforeEach(function () {
    // runs before each test in this block
  });

  afterEach(function () {
    // runs after each test in this block
  });

  after(function () {
    // runs once after the last test in this block
  });

  it('should return true for Uint8Array view', function () {
    const buf = new ArrayBuffer(8);
    const view = new Uint8Array(buf);
    assert.strictEqual(node_forge.util.isArrayBufferView(view), true);
  });

  it('should return true for DataView', function () {
    const buf = new ArrayBuffer(16);
    const view = new DataView(buf);
    assert.strictEqual(node_forge.util.isArrayBufferView(view), true);
  });

  it('should return true for Float32Array view', function () {
    const buf = new ArrayBuffer(12);
    const view = new Float32Array(buf);
    assert.strictEqual(node_forge.util.isArrayBufferView(view), true);
  });

  it('should return true for Node.js Buffer (inherits from Uint8Array)', function () {
    const buf = Buffer.from('hello');
    // Node Buffer satisfies the same checks (has .buffer and .byteLength)
    assert.strictEqual(node_forge.util.isArrayBufferView(buf), true);
  });

  it('should return false for plain ArrayBuffer (no .buffer property)', function () {
    const buf = new ArrayBuffer(4);
    assert.strictEqual(node_forge.util.isArrayBufferView(buf), false);
  });

  it('should return false for plain objects', function () {
    const badObj = { foo: 'bar' };
    assert.strictEqual(node_forge.util.isArrayBufferView(badObj), false);
  });

  it('should return false for null and undefined', function () {
    // node-forge returns null for these inputs; coerce to boolean for the expected false.
    assert.strictEqual(!!node_forge.util.isArrayBufferView(null), false);
    assert.strictEqual(!!node_forge.util.isArrayBufferView(undefined), false);
  });

  it('should return false for primitive types (number, string, boolean)', function () {
    assert.strictEqual(node_forge.util.isArrayBufferView(123), false);
    assert.strictEqual(node_forge.util.isArrayBufferView('test'), false);
    assert.strictEqual(node_forge.util.isArrayBufferView(true), false);
  });

  it('should return false for plain arrays', function () {
    const arr = [1, 2, 3];
    assert.strictEqual(node_forge.util.isArrayBufferView(arr), false);
  });
});
