let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.binary.base58.decode', function (done) {
    // Prepare a known UTF‑8 string
    const original = 'Hello World! This is a test of base58 encoding/decoding.';

    // Convert the UTF‑8 string to a Forge binary buffer
    const buffer = forge.util.createBuffer(original, 'utf8');

    // Encode the buffer using the library's base58 encoder
    // `encode` expects a Forge ByteBuffer, so we pass the buffer directly
    const encoded = forge.util.binary.base58.encode(buffer);

    // Decode the base58 string back to a binary string
    const decodedBinary = forge.util.binary.base58.decode(encoded);
    // Convert the binary string back to a UTF‑8 string
    const decoded = forge.util.decodeUtf8(decodedBinary);

    // The decoded result should be exactly the original string
    assert.strictEqual(decoded, original);

    // Also verify that decoding with a maxline argument works (should be identical)
    const decodedBinaryWithMaxline = forge.util.binary.base58.decode(encoded, 64);
    const decodedWithMaxline = forge.util.decodeUtf8(decodedBinaryWithMaxline);
    assert.strictEqual(decodedWithMaxline, original);

    done();
  });
});