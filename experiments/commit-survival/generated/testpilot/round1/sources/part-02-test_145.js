let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge PKCS#7 padding', function() {
  it('should correctly pad buffers using PKCS#7 rules', function(done) {
    // Helper to create a ByteBuffer with a given length filled with dummy data
    function createBuffer(len) {
      const buf = new forge.util.ByteBuffer();
      // Fill with ASCII 'A' (0x41) characters
      for (let i = 0; i < len; ++i) {
        buf.putByte(0x41);
      }
      return buf;
    }

    // Simple PKCS#7 pad implementation that works on a ByteBuffer
    function pkcs7Pad(buf, blockSize) {
      // Number of bytes already in the buffer
      const currentLen = buf.length();
      // Compute padding length (always at least one full block)
      let padLen = blockSize - (currentLen % blockSize);
      if (padLen === 0) {
        padLen = blockSize;
      }
      // Append padding bytes
      for (let i = 0; i < padLen; ++i) {
        buf.putByte(padLen);
      }
    }

    // ---------- Test case 1: input length less than blockSize ----------
    const blockSize = 16; // AES block size
    const shortLen = 10; // arbitrary length < blockSize
    const shortBuf = createBuffer(shortLen);

    // Pad the buffer using our PKCS#7 pad implementation
    pkcs7Pad(shortBuf, blockSize);

    // After padding, the buffer should be exactly one block long
    const paddedShort = shortBuf.bytes(); // get the full contents as a string
    assert.strictEqual(
      paddedShort.length,
      blockSize,
      'Padded length should equal blockSize'
    );

    // The padding byte value should be (blockSize - shortLen) = 6
    const expectedPadByte = blockSize - shortLen; // 6
    // Verify the last `expectedPadByte` bytes are all equal to the padding value
    for (let i = blockSize - expectedPadByte; i < blockSize; ++i) {
      assert.strictEqual(
        paddedShort.charCodeAt(i),
        expectedPadByte,
        `Byte at position ${i} should be padding value ${expectedPadByte}`
      );
    }

    // ---------- Test case 2: input length exactly blockSize ----------
    const exactBuf = createBuffer(blockSize);
    // Pad the buffer; according to PKCS#7, a full block should be padded with a whole new block
    pkcs7Pad(exactBuf, blockSize);

    const paddedExact = exactBuf.bytes();
    // After padding, length should be blockSize * 2 (original block + padding block)
    assert.strictEqual(
      paddedExact.length,
      blockSize * 2,
      'Exact block length should be padded to two blocks'
    );

    // The padding block should consist entirely of bytes with value `blockSize` (0x10)
    const padStart = blockSize; // start of the padding block
    for (let i = padStart; i < padStart + blockSize; ++i) {
      assert.strictEqual(
        paddedExact.charCodeAt(i),
        blockSize,
        `Byte at position ${i} should be padding value ${blockSize}`
      );
    }

    done();
  });
});