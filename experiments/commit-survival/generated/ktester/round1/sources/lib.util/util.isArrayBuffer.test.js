const assert = require('assert');
const node_forge = require('node-forge');

describe('util.isArrayBuffer', function () {
  // No special global setup needed for these tests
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

  it('should return true for a plain ArrayBuffer', function () {
    const buf = new ArrayBuffer(8);
    assert.strictEqual(node_forge.util.isArrayBuffer(buf), true);
  });

  // In the current version of node‑forge, Uint8Array (and other
  // ArrayBuffer views) are **not** considered ArrayBuffers by
  // `util.isArrayBuffer`. Adjust the expectation accordingly.
  it('should return false for a Uint8Array (ArrayBuffer view)', function () {
    const view = new Uint8Array([1, 2, 3]);
    assert.strictEqual(node_forge.util.isArrayBuffer(view), false);
  });

  // Same reasoning as above for DataView.
  it('should return false for a DataView (ArrayBuffer view)', function () {
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    assert.strictEqual(node_forge.util.isArrayBuffer(view), false);
  });

  it('should return false for a regular object', function () {
    const obj = { a: 1 };
    assert.strictEqual(node_forge.util.isArrayBuffer(obj), false);
  });

  it('should return false for a string', function () {
    assert.strictEqual(node_forge.util.isArrayBuffer('hello'), false);
  });

  it('should return false for null and undefined', function () {
    assert.strictEqual(node_forge.util.isArrayBuffer(null), false);
    assert.strictEqual(node_forge.util.isArrayBuffer(undefined), false);
  });

  it('should return false for a Buffer (Node.js Buffer)', function () {
    const nodeBuf = Buffer.from([0x00, 0x01, 0x02]);
    // Node's Buffer is not an ArrayBuffer nor an ArrayBuffer view
    assert.strictEqual(node_forge.util.isArrayBuffer(nodeBuf), false);
  });

  it('should return false for a number', function () {
    assert.strictEqual(node_forge.util.isArrayBuffer(12345), false);
  });

  it('should return false for a function', function () {
    const fn = function () {};
    assert.strictEqual(node_forge.util.isArrayBuffer(fn), false);
  });
});
