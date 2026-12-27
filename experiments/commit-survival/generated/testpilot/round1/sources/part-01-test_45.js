let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.putBytes', function(done) {
    const util = node_forge.util;

    // Create an empty DataBuffer
    const buf = util.createBuffer();

    // ---- Test without encoding (binary) ----
    // Build a binary string: 0x00, 0xFF, 0x41 ('A')
    const binaryStr = String.fromCharCode(0x00, 0xFF, 0x41);
    buf.putBytes(binaryStr);               // put raw bytes
    assert.strictEqual(buf.length(), 3);   // length should be 3
    assert.strictEqual(buf.toHex(), '00ff41'); // hex view matches

    // ---- Test with UTF‑8 encoding ----
    const utf8Str = 'é'; // U+00E9, encoded as 0xC3 0xA9 in UTF‑8
    // node-forge's putBytes expects a binary string, so encode the UTF‑8
    // string to a binary string first.
    buf.putBytes(util.encodeUtf8(utf8Str)); // put UTF‑8 bytes

    // Buffer now contains 5 bytes: previous 3 + 2 UTF‑8 bytes
    assert.strictEqual(buf.length(), 5);
    assert.strictEqual(buf.toHex(), '00ff41c3a9');

    // Verify the actual bytes using Node's Buffer for easy comparison
    const allBytes = buf.getBytes(); // retrieve all bytes and empty the buffer
    const nodeBuf = Buffer.from(allBytes, 'binary');
    assert.deepStrictEqual(
      nodeBuf,
      Buffer.from([0x00, 0xFF, 0x41, 0xC3, 0xA9])
    );

    done();
  });
});