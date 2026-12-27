const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.encrypt', function () {
  let gcmMode;
  const blockSize = 16; // 128‑bit block

  // a very small dummy block‑cipher that just XORs the input block with 0xffffffff
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      // `inBlock` and `outBlock` are binary strings of length `blockSize`
      // Convert them to byte arrays, XOR each byte, and write back to outBlock.
      for (let i = 0; i < inBlock.length; ++i) {
        // produce a deterministic “encrypted” byte
        outBlock[i] = inBlock.charCodeAt(i) ^ 0xff;
      }
    },
    // decrypt is never used by GCM encrypt, but provide a stub
    decrypt: function () {}
  };

  // Helper to create a buffer filled with sequential bytes 0x00‑0x0F
  function createPlaintextBuffer() {
    const buf = node_forge.util.createBuffer();
    for (let i = 0; i < blockSize; ++i) {
      buf.putByte(i);
    }
    return buf;
  }

  beforeEach(function () {
    // instantiate a fresh GCM mode object before each test
    gcmMode = new node_forge.cipher.modes.gcm({
      cipher: dummyCipher,
      blockSize: blockSize
    });

    // start the mode with a 12‑byte IV (the recommended size for GCM)
    const iv = node_forge.util.createBuffer();
    // 12 zero bytes – any value works as long as it is 12 bytes long
    for (let i = 0; i < 12; ++i) {
      iv.putByte(0);
    }
    gcmMode.start({ iv: iv });
  });

  afterEach(function () {
    // clean references
    gcmMode = null;
  });

  it('should return true when called with an empty input buffer', function () {
    const input = node_forge.util.createBuffer(); // empty
    const output = node_forge.util.createBuffer();

    const ret = gcmMode.encrypt(input, output, true);
    // According to the implementation, encrypt returns true for empty input
    assert.strictEqual(ret, true);
    // No output should be produced
    assert.strictEqual(output.length(), 0);
    // Cipher length should still be zero
    assert.strictEqual(gcmMode._cipherLength, 0);
  });

  it('should encrypt a full block and update internal state', function () {
    const input = createPlaintextBuffer(); // 16 bytes
    const output = node_forge.util.createBuffer();

    // encrypt the full block; finish flag set to true to force finalisation
    const ret = gcmMode.encrypt(input, output, true);

    // encrypt does not return a value for a non‑empty block
    assert.strictEqual(ret, undefined);

    // output length must equal the block size
    assert.strictEqual(output.length(), blockSize);

    // Read back the first 32‑bit integer from the output buffer as unsigned
    const firstWord = output.getInt32() >>> 0;
    // Expected value: (0xffffffff ^ 0x00010203) = 0xFFFEFDFC
    const expectedFirstWord = 0xFFFEFDFC;
    assert.strictEqual(firstWord, expectedFirstWord);

    // Ensure the internal cipher length was updated to one full block
    assert.strictEqual(gcmMode._cipherLength, blockSize);
  });
});
