let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.truncate', function () {
    // Create a DataBuffer and add some data
    const db = new forge.util.DataBuffer();
    db.putBytes('HelloWorld');

    // `truncate(count)` removes *count* bytes from the end of the buffer.
    // Remove the last 5 bytes, leaving the first 5 characters.
    db.truncate(5);
    assert.strictEqual(db.getBytes(), 'Hello');

    // Empty the buffer – the library provides a `clear()` method for this.
    db.clear();
    assert.strictEqual(db.getBytes(), '');

    // Add new data.
    db.putBytes('ABC');

    // Truncating with a count larger than the current length should not modify the buffer.
    // In node‑forge this throws an error, so we catch it and verify the buffer is unchanged.
    try {
      db.truncate(10);
    } catch (e) {
      // Expected – ignore the exception.
    }
    assert.strictEqual(db.getBytes(), 'ABC');
  });
});