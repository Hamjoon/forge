let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.putSignedInt', function(done) {
    // Create a ByteBuffer instance
    const bb = new node_forge.util.ByteBuffer();

    // Stub out putInt so we can capture its arguments
    let called = false;
    let captured = {};
    const originalPutInt = bb.putInt;
    bb.putInt = function(i, n) {
      called = true;
      captured.i = i;
      captured.n = n;
      // Return `this` to keep chaining behavior consistent
      return this;
    };

    // ---- Test with a negative integer ----
    const negVal = -7;
    const negBytes = 2; // n = number of bytes
    bb.putSignedInt(negVal, negBytes);

    assert.strictEqual(called, true, 'putInt should be called for a negative value');
    const expectedNeg = negVal + (2 << (negBytes - 1));
    assert.strictEqual(captured.i, expectedNeg,
      'putInt should receive the transformed unsigned value for a negative input');
    assert.strictEqual(captured.n, negBytes,
      'putInt should receive the same byte length that was passed to putSignedInt');

    // Reset capture flags for the next test
    called = false;
    captured = {};

    // ---- Test with a non‑negative integer ----
    const posVal = 12345;
    const posBytes = 3;
    bb.putSignedInt(posVal, posBytes);

    assert.strictEqual(called, true, 'putInt should be called for a non‑negative value');
    assert.strictEqual(captured.i, posVal,
      'putInt should receive the original value when i >= 0');
    assert.strictEqual(captured.n, posBytes,
      'putInt should receive the same byte length that was passed to putSignedInt');

    // Restore original method (good practice, though not required for this isolated test)
    bb.putInt = originalPutInt;

    done();
  });
});