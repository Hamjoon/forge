// test_569.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge', function () {
  // A simple sanity‑check test – you can replace the body with whatever
  // functionality you actually want to verify.
  it('should clear a buffer correctly', function () {
    // Create a buffer containing some data
    const buf = forge.util.createBuffer('hello world');

    // Clear the buffer (node‑forge buffers have a clear() method)
    buf.clear();

    // After clearing, the buffer length should be zero
    assert.strictEqual(buf.length(), 0);
  });
});