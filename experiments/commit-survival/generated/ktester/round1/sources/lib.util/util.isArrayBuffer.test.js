const assert = require('assert');
const node_forge = require('node-forge');

describe('util.isArrayBuffer', function () {
  it('should return true for a true ArrayBuffer instance', function () {
    const buf = new ArrayBuffer(8);
    assert.strictEqual(node_forge.util.isArrayBuffer(buf), true);
  });

  it('should return false for an ArrayBuffer view (TypedArray)', function () {
    const view = new Uint8Array(8);
    assert.strictEqual(node_forge.util.isArrayBuffer(view), false);
  });

  it('should return false for a DataView instance', function () {
    const view = new DataView(new ArrayBuffer(8));
    assert.strictEqual(node_forge.util.isArrayBuffer(view), false);
  });

  it('should return false for non‑ArrayBuffer values', function () {
    const values = [
      null,
      undefined,
      42,
      'string',
      {},
      [],
      function () {}
    ];
    values.forEach(v => {
      assert.strictEqual(
        node_forge.util.isArrayBuffer(v),
        false,
        `Failed for value: ${v}`
      );
    });
  });

  it('should return false when ArrayBuffer is undefined in the environment', function () {
    // Save original reference
    const originalArrayBuffer = global.ArrayBuffer;
    try {
      // Simulate environment without ArrayBuffer
      global.ArrayBuffer = undefined;
      const someObj = { foo: 'bar' };
      assert.strictEqual(node_forge.util.isArrayBuffer(someObj), false);
    } finally {
      // Restore original reference
      global.ArrayBuffer = originalArrayBuffer;
    }
  });
});
