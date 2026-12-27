let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.putString', function (done) {
    // Create a new ByteBuffer (the recommended way to work with forge buffers)
    let buffer = forge.util.createBuffer();

    // Test string to encode
    const testString = 'Hello, 世界';

    // Use putString with explicit UTF‑16 encoding
    // (forge's putString defaults to UTF‑8, so we must specify 'utf16')
    buffer.putString(testString, 'utf16');

    // Retrieve the raw bytes from the buffer
    const result = buffer.getBytes();

    // Expected UTF‑16 encoding of the test string using node‑forge's helper
    const expected = forge.util.encodeUtf16(testString);

    // Verify that the buffer contains exactly the UTF‑16 encoded bytes
    assert.strictEqual(result, expected);

    done();
  });
});