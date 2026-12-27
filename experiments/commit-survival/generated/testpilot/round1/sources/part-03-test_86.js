let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.text.utf8.encode', function(done) {
    // Sample string containing ASCII and multibyte characters
    const testStr = 'Hello, 世界';

    // Expected UTF‑8 byte sequence using Node's Buffer for reference
    const expectedBytes = Buffer.from(testStr, 'utf8');

    // -------------------------------------------------
    // 1. Call encode without providing an output buffer
    // -------------------------------------------------
    const resultArray = node_forge.util.text.utf8.encode(testStr);
    // resultArray should be a Uint8Array with the same length as expectedBytes
    assert.ok(resultArray instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.strictEqual(resultArray.length, expectedBytes.length, 'Length should match');
    // Compare each byte
    for (let i = 0; i < expectedBytes.length; ++i) {
      assert.strictEqual(resultArray[i], expectedBytes[i], `Byte ${i} should match`);
    }

    // -------------------------------------------------
    // 2. Call encode with a pre‑allocated buffer and offset
    // -------------------------------------------------
    const offset = 3;
    // Allocate a buffer larger than needed and fill with a sentinel value (0xFF)
    const outBuffer = new Uint8Array(expectedBytes.length + offset + 5);
    outBuffer.fill(0xFF);
    // Encode into the buffer at the given offset
    const bytesWritten = node_forge.util.text.utf8.encode(testStr, outBuffer, offset);
    // The function should return the number of bytes written
    assert.strictEqual(bytesWritten, expectedBytes.length, 'Returned byte count should match');

    // Verify that the bytes were written at the correct offset
    for (let i = 0; i < expectedBytes.length; ++i) {
      assert.strictEqual(outBuffer[offset + i], expectedBytes[i], `Byte at position ${offset + i} should match`);
    }

    // Verify that bytes before and after the written region remain unchanged (still 0xFF)
    for (let i = 0; i < offset; ++i) {
      assert.strictEqual(outBuffer[i], 0xFF, `Pre‑offset byte ${i} should remain unchanged`);
    }
    for (let i = offset + expectedBytes.length; i < outBuffer.length; ++i) {
      assert.strictEqual(outBuffer[i], 0xFF, `Post‑write byte ${i} should remain unchanged`);
    }

    done();
  });
});