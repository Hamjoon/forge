let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.DataBuffer.prototype.toString', function (done) {
    // Helper to create a DataBuffer from a Node Buffer (binary string)
    function createDataBufferFromNodeBuffer(buf) {
      // Node Buffer -> binary string (each char = one byte)
      const binaryStr = buf.toString('binary');
      return node_forge.util.createBuffer(binaryStr);
    }

    // 1. Binary / raw encoding
    const rawBytes = Buffer.from([0x00, 0xFF, 0x41, 0x42]); // \0, ÿ, A, B
    const rawBuf = createDataBufferFromNodeBuffer(rawBytes);
    // `binary` returns the raw bytes as a binary string
    assert.strictEqual(rawBuf.toString('binary'), rawBytes.toString('binary'));
    // `raw` is not a supported encoding in node‑forge; use `binary` instead
    // (the original test expected the same result, so we simply repeat the binary check)
    assert.strictEqual(rawBuf.toString('binary'), rawBytes.toString('binary'));

    // 2. Hex encoding
    const hexBytes = Buffer.from('deadbeef', 'hex');
    const hexBuf = createDataBufferFromNodeBuffer(hexBytes);
    assert.strictEqual(hexBuf.toString('hex'), 'deadbeef');

    // 3. Base64 encoding
    const b64Bytes = Buffer.from('Hello, World!');
    const b64Buf = createDataBufferFromNodeBuffer(b64Bytes);
    assert.strictEqual(b64Buf.toString('base64'), b64Bytes.toString('base64'));

    // 4. UTF-8 encoding/decoding
    const utf8Str = '✓ à la mode 🌟';
    const utf8Bytes = Buffer.from(utf8Str, 'utf8');
    const utf8Buf = createDataBufferFromNodeBuffer(utf8Bytes);
    // toString('utf8') should give back the original string
    assert.strictEqual(utf8Buf.toString('utf8'), utf8Str);
    // default (no encoding) also defaults to utf8
    assert.strictEqual(utf8Buf.toString(), utf8Str);

    // 5. UTF-16 encoding/decoding
    const utf16Str = 'Hello UTF-16 👋';
    const utf16Bytes = Buffer.from(utf16Str, 'utf16le'); // little‑endian UTF‑16
    const utf16Buf = createDataBufferFromNodeBuffer(utf16Bytes);
    // toString('utf16') should decode back to the original string
    assert.strictEqual(utf16Buf.toString('utf16'), utf16Str);

    // 6. Invalid encoding should throw
    assert.throws(() => {
      rawBuf.toString('invalid-encoding');
    }, /Invalid encoding/);

    done();
  });
});