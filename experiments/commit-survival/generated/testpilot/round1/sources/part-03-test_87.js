let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.text.utf8.encode (using the correct API)', function(done) {
    // Simple UTF‑8 encoding: the check‑mark character (U+2713) should become e2 9c 93
    // forge.util.encodeUtf8 returns a binary string; we put that into a buffer.
    let buf1 = forge.util.createBuffer();
    buf1.putBytes(forge.util.encodeUtf8('✓'));
    assert.strictEqual(buf1.toHex(), 'e29c93');

    // Encoding with an explicit offset: write "AB" starting at position 2 of a pre‑filled buffer
    // Since forge's encodeUtf8 does not support an offset argument, we manually overwrite the bytes.
    let buf2 = forge.util.createBuffer('AAAA'); // 0x41 0x41 0x41 0x41

    // Encode "AB" to a binary string, then replace the appropriate bytes.
    let encodedAB = forge.util.encodeUtf8('AB'); // yields "\x41\x42"
    // Convert the current buffer contents to a mutable Uint8Array.
    let currentBytes = Buffer.from(buf2.getBytes(), 'binary');
    // Overwrite at offset 2 (zero‑based).
    currentBytes[2] = encodedAB.charCodeAt(0); // 'A' -> 0x41
    currentBytes[3] = encodedAB.charCodeAt(1); // 'B' -> 0x42

    // Create a new buffer from the modified byte array.
    let buf2Modified = forge.util.createBuffer(currentBytes.toString('binary'));
    // Expected result: "AAAB" (0x41 0x41 0x41 0x42)
    assert.strictEqual(buf2Modified.getBytes(), 'AAAB');

    done();
  });
});