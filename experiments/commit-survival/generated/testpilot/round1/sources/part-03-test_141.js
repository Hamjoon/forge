let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.modes.cbc.prototype.unpad', function (done) {
    // Helper to convert a Buffer to a binary string (node‑forge expects binary strings)
    const toBinaryString = (buf) => buf.toString('binary');

    // ----- Valid padding case -----
    const blockSize = 8;                     // 8‑byte block size for the test
    const plain = Buffer.from('HELLO');      // 5 bytes of data
    const padLen = blockSize - (plain.length % blockSize); // 3 bytes of padding
    const padding = Buffer.alloc(padLen, padLen); // PKCS#7 padding: 0x03 0x03 0x03
    const padded = Buffer.concat([plain, padding]); // "HELLO\x03\x03\x03"

    // Create a forge ByteBuffer containing the padded data
    const bb = new node_forge.util.ByteBuffer(toBinaryString(padded));

    // Call the unpad method (it mutates the ByteBuffer)
    // Pass the correct blockSize so the routine knows how many bytes a block contains
    node_forge.cipher.modes.cbc.prototype.unpad(bb, { blockSize });

    // After unpadding, the ByteBuffer should contain only the original plaintext
    const unpadded = bb.getBytes(); // get all remaining bytes as a binary string
    assert.strictEqual(
      unpadded,
      toBinaryString(plain),
      'Unpadded data should match original plaintext'
    );

    // ----- Invalid padding case -----
    // Construct data with an incorrect padding pattern (e.g., 0x02 0x03 0x04)
    const badPadding = Buffer.from([0x02, 0x03, 0x04]);
    const badPadded = Buffer.concat([plain, badPadding]); // "HELLO\x02\x03\x04"
    const badBb = new node_forge.util.ByteBuffer(toBinaryString(badPadded));

    // The unpad method should throw an error for invalid padding
    assert.throws(() => {
      node_forge.cipher.modes.cbc.prototype.unpad(badBb, { blockSize });
    }, /invalid padding/i, 'Invalid padding should cause an exception');

    done();
  });
});