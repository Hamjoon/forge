let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.text.utf16.encode', function(done) {
    // Sample string containing BMP and surrogate pair characters
    const str = 'ABC\uD834\uDD1E'; // "ABC𝄞"

    // ---- Test without providing an output buffer ----
    const out = node_forge.util.text.utf16.encode(str);
    // Should return a Uint8Array
    assert.ok(out instanceof Uint8Array, 'Result should be a Uint8Array');
    // Length must be exactly 2 bytes per character
    assert.strictEqual(out.length, str.length * 2, 'Output length mismatch');

    // Verify the underlying Uint16 values match the char codes
    const view = new Uint16Array(out.buffer);
    for (let i = 0; i < str.length; ++i) {
      assert.strictEqual(
        view[i],
        str.charCodeAt(i),
        `Char code at position ${i} does not match`
      );
    }

    // ---- Test with a pre‑allocated output buffer ----
    // Allocate a buffer larger than needed to ensure we don't overflow
    const buffer = new Uint8Array(str.length * 2 + 4);
    // Encode into the buffer starting at offset 0
    const bytesWritten = node_forge.util.text.utf16.encode(str, buffer, 0);
    // The function should return the number of bytes written
    assert.strictEqual(bytesWritten, str.length * 2, 'Byte count mismatch');

    // The slice of the buffer that was written should equal the previous result
    const writtenSlice = buffer.subarray(0, bytesWritten);
    assert.deepStrictEqual(
      writtenSlice,
      out,
      'Encoded bytes with provided buffer do not match the default output'
    );

    done();
  });
});