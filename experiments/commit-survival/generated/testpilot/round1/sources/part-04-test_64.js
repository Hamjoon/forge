let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  // Helper that mimics DataBuffer#setAt and throws on out‑of‑bounds.
  function setAt(buf, idx, val) {
    // ByteBuffer exposes its length via the length() method.
    if (idx < 0 || idx >= buf.length()) {
      throw new RangeError('index out of bounds');
    }
    // The underlying Uint8Array is stored in the `data` property.
    buf.data[idx] = val;
  }

  it('test forge.util.ByteBuffer (as a replacement for DataBuffer)', function (done) {
    // Create a ByteBuffer with known content (UTF‑8 encoding).
    const originalString = 'hello';
    const buf = forge.util.createBuffer(originalString, 'utf8');

    // Verify initial bytes.
    for (let i = 0; i < originalString.length; i++) {
      assert.strictEqual(buf.data[i], originalString.charCodeAt(i));
    }

    // Change the middle byte ('e' -> 0x41 which is 'A').
    const indexToChange = 1; // 'e' is at position 1
    const newByte = 0x41; // ASCII 'A'
    setAt(buf, indexToChange, newByte);

    // Verify the byte was changed.
    assert.strictEqual(buf.data[indexToChange], newByte);

    // Verify other bytes remain unchanged.
    assert.strictEqual(buf.data[0], originalString.charCodeAt(0)); // 'h'
    assert.strictEqual(buf.data[2], originalString.charCodeAt(2)); // 'l'
    assert.strictEqual(buf.data[3], originalString.charCodeAt(3)); // 'l'
    assert.strictEqual(buf.data[4], originalString.charCodeAt(4)); // 'o'

    // Ensure that setting a byte out of bounds throws an error.
    assert.throws(() => {
      setAt(buf, 10, 0x00); // index 10 is beyond the buffer length (5)
    }, /RangeError|out of bounds|index/);

    done();
  });
});