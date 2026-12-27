let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cbc.prototype.pad', function(done) {
    // Helper to create a ByteBuffer with a given length filled with dummy data
    function createBuffer(len) {
      const buf = new node_forge.util.ByteBuffer();
      // Fill with ASCII 'A' (0x41) characters
      for (let i = 0; i < len; ++i) {
        buf.putByte(0x41);
      }
      return buf;
    }

    // Reference to the CBC mode object (contains blockSize and pad method)
    const cbcMode = node_forge.cipher.modes.cbc;

    // ---------- Test case 1: input length less than blockSize ----------
    const blockSize = cbcMode.blockSize; // typically 16 for AES
    const shortLen = 10; // arbitrary length < blockSize
    const shortBuf = createBuffer(shortLen);

    // Pad the buffer using the CBC mode's pad function
    cbcMode.pad.call(cbcMode, shortBuf, {});

    // After padding, the buffer should be exactly one block long
    const paddedShort = shortBuf.bytes(); // get the full contents as a string
    assert.strictEqual(paddedShort.length, blockSize, 'Padded length should equal blockSize');

    // The padding byte value should be (blockSize - shortLen) = 6
    const expectedPadByte = blockSize - shortLen; // 6
    // Verify the last `expectedPadByte` bytes are all equal to the padding value
    for (let i = blockSize - expectedPadByte; i < blockSize; ++i) {
      assert.strictEqual(paddedShort.charCodeAt(i), expectedPadByte,
        `Byte at position ${i} should be padding value ${expectedPadByte}`);
    }

    // ---------- Test case 2: input length exactly blockSize ----------
    const exactBuf = createBuffer(blockSize);
    // Pad the buffer; according to PKCS#7, a full block should be padded with a whole new block
    cbcMode.pad.call(cbcMode, exactBuf, {});

    const paddedExact = exactBuf.bytes();
    // After padding, length should be blockSize * 2 (original block + padding block)
    assert.strictEqual(paddedExact.length, blockSize * 2,
      'Exact block length should be padded to two blocks');

    // The padding block should consist entirely of bytes with value `blockSize` (0x10)
    const padStart = blockSize; // start of the padding block
    for (let i = padStart; i < padStart + blockSize; ++i) {
      assert.strictEqual(paddedExact.charCodeAt(i), blockSize,
        `Byte at position ${i} should be padding value ${blockSize}`);
    }

    done();
  });
});