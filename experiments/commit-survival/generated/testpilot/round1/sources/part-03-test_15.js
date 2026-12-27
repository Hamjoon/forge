const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.util.ByteBuffer.prototype.getInt16Le', function () {
    // Create a new ByteBuffer
    const bb = new forge.util.ByteBuffer();

    // Write a positive 16‑bit integer in little‑endian order
    bb.putInt16Le(0x1234);
    // Write a negative 16‑bit integer (should be stored as 0xFFFF)
    bb.putInt16Le(-1);

    // Reset the read position to the start of the buffer.
    // Some older versions of node‑forge do not expose `seek`,
    // so fall back to manually resetting the internal pointer.
    if (typeof bb.seek === 'function') {
      bb.seek(0);
    } else {
      bb.read = 0;
    }

    // Read the values back using getInt16Le
    const val1 = bb.getInt16Le();
    const val2 = bb.getInt16Le();

    // Verify that the values match what was written
    assert.strictEqual(val1, 0x1234);
    assert.strictEqual(val2, -1);
  });
});