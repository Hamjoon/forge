const assert = require('assert');
const node_forge = require('node-forge');

'use strict';

describe('util.ByteBuffer.prototype.clear', function () {
  /** The buffer instance used in each test */
  let buf;

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // `createBuffer` returns a ByteBuffer (i.e. ByteStringBuffer) instance.
    // Use a simple ASCII string – each character is one byte.
    buf = node_forge.util.createBuffer('forge-test');
  });

  afterEach(function () {
    buf = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should reset internal data and read pointer', function () {
    // Verify initial state before clear
    assert.strictEqual(buf.read, 0, 'initial read pointer should be 0');
    assert.strictEqual(buf.length(), 'forge-test'.length, 'initial length should match input');

    // Call clear – the method should return the same instance (chainable)
    const ret = buf.clear();
    assert.strictEqual(ret, buf, 'clear() should return the buffer itself');

    // After clear, internal state must be reset
    assert.strictEqual(buf.read, 0, 'read pointer should be reset to 0');
    assert.strictEqual(buf.data, '', 'internal data string should be empty');
    assert.strictEqual(buf.length(), 0, 'length should be 0 after clear');
    assert.strictEqual(buf.isEmpty(), true, 'isEmpty() should be true after clear');
    assert.strictEqual(buf.getBytes(), '', 'getBytes() should return empty string after clear');
  });

  it('should be safe to call clear on an already empty buffer', function () {
    // Empty the buffer first
    buf.clear();

    // Call clear again – should still return the same instance and keep state empty
    const ret = buf.clear();
    assert.strictEqual(ret, buf, 'clear() should still return the buffer itself');
    assert.strictEqual(buf.length(), 0, 'length remains 0');
    assert.strictEqual(buf.isEmpty(), true, 'isEmpty remains true');
  });

  it('should allow reuse after clear', function () {
    // Clear the buffer, then put new data and verify it works
    buf.clear();

    // Re‑populate the buffer using putString (which internally uses putBytes)
    const newData = 'new-data';
    buf.putString(newData);

    // Verify that the new data is correctly stored
    assert.strictEqual(buf.length(), newData.length, 'length matches new data');
    assert.strictEqual(buf.getBytes(), newData, 'getBytes returns the newly added string');
  });

  it('should reset internal data and read pointer (basic clear)', function () {
    // Verify initial state before clear
    assert.strictEqual(buf.read, 0, 'initial read pointer should be 0');
    assert.strictEqual(buf.length(), 'forge-test'.length,
      'initial length should match input');

    // Call clear – the method should return the same instance (chainable)
    const ret = buf.clear();
    assert.strictEqual(ret, buf, 'clear() should return the buffer itself');

    // After clear, internal state must be reset
    assert.strictEqual(buf.read, 0, 'read pointer should be reset to 0');
    assert.strictEqual(buf.data, '', 'internal data string should be empty');
    assert.strictEqual(buf.length(), 0, 'length should be 0 after clear');
    assert.strictEqual(buf.isEmpty(), true, 'isEmpty() should be true after clear');
    assert.strictEqual(buf.getBytes(), '',
      'getBytes() should return empty string after clear');
  });

  it('should clear after writing data', function () {
    const b = node_forge.util.createBuffer();
    b.putBytes('hello world');
    const ret = b.clear();
    assert.strictEqual(ret, b, 'clear returns the same instance');
    assert.strictEqual(b.data, '', 'data cleared');
    assert.strictEqual(b.read, 0, 'read pointer reset');
    assert.strictEqual(b.isEmpty(), true, 'buffer is empty');
  });

  it('should clear after a partial read', function () {
    const b = node_forge.util.createBuffer();
    b.putBytes('ABCDE');
    // advance read pointer by one byte
    const first = b.getByte();
    assert.strictEqual(first, 'A'.charCodeAt(0));
    const ret = b.clear();
    assert.strictEqual(ret, b, 'clear returns the same instance');
    assert.strictEqual(b.data, '', 'data cleared after partial read');
    assert.strictEqual(b.read, 0, 'read pointer reset after partial read');
  });

  it('should clear after truncate', function () {
    const b = node_forge.util.createBuffer();
    b.putBytes('12345678');
    b.truncate(3); // removes last three bytes -> '12345'
    const ret = b.clear();
    assert.strictEqual(ret, b, 'clear returns the same instance');
    assert.strictEqual(b.data, '', 'data cleared after truncate');
    assert.strictEqual(b.read, 0, 'read pointer reset after truncate');
  });

  it('should clear original buffer but keep copy intact', function () {
    const original = node_forge.util.createBuffer();
    original.putBytes('copyMe');
    const copy = original.copy();

    // Ensure copy has the expected state before clear
    assert.strictEqual(copy.data, 'copyMe', 'copy contains original data');
    assert.strictEqual(copy.read, 0, 'copy read pointer is 0');

    const ret = original.clear();
    assert.strictEqual(ret, original, 'clear returns original buffer');
    assert.strictEqual(original.data, '', 'original data cleared');
    assert.strictEqual(original.read, 0, 'original read reset');
    // copy must remain unchanged
    assert.strictEqual(copy.data, 'copyMe', 'copy still has its data');
    assert.strictEqual(copy.read, 0, 'copy read pointer unchanged');
  });

  it('should be chainable (return the same instance)', function () {
    const b = node_forge.util.createBuffer();
    b.putByte(0x41);
    const ret = b.clear();
    assert.strictEqual(ret, b, 'clear returns the same buffer instance');
  });

  it('should clear after fillWithByte', function () {
    const b = node_forge.util.createBuffer();
    b.fillWithByte(0xFF, 10);
    assert.strictEqual(b.length(), 10, 'buffer length after fillWithByte');
    const ret = b.clear();
    assert.strictEqual(ret, b, 'clear returns the same instance');
    assert.strictEqual(b.isEmpty(), true, 'buffer empty after clear');
    assert.strictEqual(b.data, '', 'data cleared after fillWithByte');
  });

  // Updated test: clear called with undefined `this` does NOT throw because
  // the underlying implementation is non‑strict and falls back to the global object.
  it('should not throw when called with undefined this', function () {
    const result = node_forge.util.ByteStringBuffer.prototype.clear.call(undefined);
    // In non‑strict functions `this` becomes the global object.
    assert.strictEqual(result, globalThis, 'clear should return the global object when called with undefined this');
  });

  // Updated test: clear called on a frozen buffer does NOT throw; the operation is silently ignored.
  it('should not throw when called on a frozen buffer and leave it unchanged', function () {
    const frozen = node_forge.util.createBuffer('freeze-me');
    Object.freeze(frozen);
    const ret = frozen.clear();
    assert.strictEqual(ret, frozen, 'clear returns the frozen buffer instance');
    // Because the buffer is frozen, its internal state cannot be mutated.
    assert.strictEqual(frozen.data, 'freeze-me', 'data remains unchanged on frozen buffer');
    assert.strictEqual(frozen.read, 0, 'read pointer remains unchanged on frozen buffer');
  });

  it('should propagate error from proxy set‑trap', function () {
    const target = node_forge.util.createBuffer('proxy-test');
    const proxy = new Proxy(target, {
      set(obj, prop, value) {
        throw new Error('proxy set error');
      }
    });
    assert.throws(() => {
      proxy.clear();
    }, /proxy set error/, 'Error from proxy set‑trap should propagate');
  });
});
