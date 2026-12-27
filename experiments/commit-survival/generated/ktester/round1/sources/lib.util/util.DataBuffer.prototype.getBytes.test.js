const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getBytes', function () {
  /** @type {util.DataBuffer} */
  let buffer;

  // Helper to convert a DataView (or Uint8Array) returned by getBytes
  // into a plain array of numbers for easy comparison.
  function viewToArray(view) {
    if (view === '') {
      return '';
    }
    // view may be a DataView (as returned by DataBuffer) or a Uint8Array.
    const arr = view instanceof Uint8Array ? view : new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    return Array.from(arr);
  }

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Create a fresh DataBuffer and fill it with the ASCII bytes for "ABCD"
    buffer = new node_forge.util.DataBuffer();
    // `putBytes` on the forge DataBuffer expects binary data. Supplying a Uint8Array
    // avoids the internal `str.charCodeAt` call that fails when a non‑string is
    // inadvertently passed.
    buffer.putBytes(new Uint8Array([65, 66, 67, 68])); // "ABCD"
  });

  afterEach(function () {
    // Release reference for GC and ensure no cross‑test contamination.
    buffer = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should return all bytes when called without arguments and clear the buffer', function () {
    const result = buffer.getBytes(); // no count
    const arr = viewToArray(result);
    assert.deepStrictEqual(arr, [65, 66, 67, 68], 'Returned bytes should match the original data');
    // Buffer should now be empty
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer should be empty after reading all bytes');
    assert.strictEqual(buffer.length(), 0, 'Length should be zero after full read');
  });

  it('should return an empty string when count is zero', function () {
    const result = buffer.getBytes(0);
    assert.strictEqual(result, '', 'Result should be an empty string for count === 0');
    // Buffer state must be unchanged
    assert.strictEqual(buffer.isEmpty(), false, 'Buffer should remain non‑empty');
    assert.strictEqual(buffer.length(), 4, 'Length should stay unchanged');
  });

  it('should read the specified number of bytes and advance the read pointer', function () {
    const first = buffer.getBytes(2);
    const arr1 = viewToArray(first);
    assert.deepStrictEqual(arr1, [65, 66], 'First two bytes should be returned');

    // After reading two bytes, length should be 2 (remaining bytes)
    assert.strictEqual(buffer.length(), 2, 'Remaining length should be 2 after reading 2 bytes');

    const second = buffer.getBytes(2);
    const arr2 = viewToArray(second);
    assert.deepStrictEqual(arr2, [67, 68], 'Next two bytes should be returned');

    // Buffer should now be empty
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer should be empty after reading all bytes');
  });

  it('should clamp count to available bytes when count exceeds buffer length', function () {
    const result = buffer.getBytes(10); // request more than available
    const arr = viewToArray(result);
    assert.deepStrictEqual(arr, [65, 66, 67, 68], 'Should return only the available bytes');
    // Buffer must be cleared after this operation
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer should be empty after over‑read');
  });

  it('should return an empty DataView when reading from an already empty buffer', function () {
    // Exhaust the buffer first
    buffer.getBytes(); // consumes all bytes
    // Now buffer is empty
    const result = buffer.getBytes(); // no count
    // result is a DataView with zero length
    assert.ok(result instanceof DataView, 'Result should be a DataView');
    assert.strictEqual(result.byteLength, 0, 'Returned DataView should have zero length');
  });

  it('default (undefined) reads all bytes and clears the buffer', function () {
    const result = buffer.getBytes(); // no argument
    assert.ok(result instanceof DataView, 'Result should be a DataView');
    assert.deepStrictEqual(viewToArray(result), [65, 66, 67, 68]);
    assert.strictEqual(buffer.isEmpty(), true, 'Buffer must be empty after full read');
    assert.strictEqual(buffer.length(), 0);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 0);
  });

  it('null argument behaves like undefined (read all, clear)', function () {
    const result = buffer.getBytes(null);
    assert.ok(result instanceof DataView);
    assert.deepStrictEqual(viewToArray(result), [65, 66, 67, 68]);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('count === 0 returns empty string and leaves buffer untouched', function () {
    const result = buffer.getBytes(0);
    assert.strictEqual(result, '', 'Result must be empty string');
    assert.strictEqual(buffer.isEmpty(), false);
    assert.strictEqual(buffer.length(), 4);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 4);
  });

  it('count less than available bytes returns that many bytes and advances read pointer', function () {
    const result = buffer.getBytes(2);
    assert.deepStrictEqual(viewToArray(result), [65, 66]);
    assert.strictEqual(buffer.length(), 2);
    assert.strictEqual(buffer.read, 2);
    assert.strictEqual(buffer.write, 4);
  });

  it('count greater than available bytes returns only the remaining bytes and empties the buffer', function () {
    const result = buffer.getBytes(10);
    assert.deepStrictEqual(viewToArray(result), [65, 66, 67, 68]);
    assert.strictEqual(buffer.isEmpty(), true);
    assert.strictEqual(buffer.read, 4);
    assert.strictEqual(buffer.write, 4);
  });

  it('negative count returns empty DataView and does not modify buffer', function () {
    const result = buffer.getBytes(-3);
    // slice with a negative length yields an empty view
    assert.ok(result instanceof DataView);
    assert.strictEqual(result.byteLength, 0);
    // buffer unchanged
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.length(), 4);
  });

  it('empty buffer with undefined returns empty DataView and stays cleared', function () {
    // empty the buffer first
    buffer.getBytes();
    const result = buffer.getBytes(); // second call on empty buffer
    assert.ok(result instanceof DataView);
    assert.strictEqual(result.byteLength, 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('empty buffer with positive count returns empty DataView and leaves state unchanged', function () {
    buffer.getBytes(); // clear it
    const result = buffer.getBytes(5);
    assert.ok(result instanceof DataView);
    assert.strictEqual(result.byteLength, 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('boolean true count returns one byte and advances read pointer', function () {
    const result = buffer.getBytes(true);
    assert.deepStrictEqual(viewToArray(result), [65]);
    assert.strictEqual(buffer.read, 1);
    assert.strictEqual(buffer.length(), 3);
  });

  it('numeric string count behaves like number', function () {
    const result = buffer.getBytes('2');
    assert.deepStrictEqual(viewToArray(result), [65, 66]);
    assert.strictEqual(buffer.read, 2);
    assert.strictEqual(buffer.length(), 2);
  });

  it('Infinity count returns whole buffer', function () {
    const result = buffer.getBytes(Infinity);
    assert.deepStrictEqual(viewToArray(result), [65, 66, 67, 68]);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('object count returns empty DataView and does not consume buffer', function () {
    const result = buffer.getBytes({});
    assert.ok(result instanceof DataView);
    assert.strictEqual(result.byteLength, 0);
    // buffer unchanged
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.length(), 4);
  });

  it('after a partial read, calling without argument returns remaining bytes and clears buffer', function () {
    // first consume two bytes
    buffer.getBytes(2);
    assert.strictEqual(buffer.read, 2);
    assert.strictEqual(buffer.length(), 2);

    // now read the rest without argument
    const result = buffer.getBytes();
    assert.deepStrictEqual(viewToArray(result), [67, 68]);
    assert.strictEqual(buffer.isEmpty(), true);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 0);
  });

  it('after full read via count, subsequent undefined call returns empty DataView', function () {
    buffer.getBytes(10); // exhaust buffer
    assert.strictEqual(buffer.isEmpty(), true);
    const result = buffer.getBytes(); // another call
    assert.ok(result instanceof DataView);
    assert.strictEqual(result.byteLength, 0);
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('Symbol count throws TypeError', function () {
    assert.throws(() => {
      buffer.getBytes(Symbol('test'));
    }, TypeError);
  });

  it('BigInt count throws TypeError', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-undef
      buffer.getBytes(10n);
    }, TypeError);
  });

  it('internal data lacking slice method throws TypeError', function () {
    buffer.data = {}; // replace with plain object
    assert.throws(() => {
      buffer.getBytes();
    }, TypeError);
  });

  it('internal data set to null throws TypeError', function () {
    buffer.data = null;
    assert.throws(() => {
      buffer.getBytes();
    }, TypeError);
  });
});
