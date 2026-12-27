const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ctr', function () {
  // Dummy block‑cipher used by the CTR mode – it simply copies the input block
  // to the output block (identity transformation). This lets us predict the
  // encrypted counter block and therefore the XOR result.
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      // not required for CTR tests
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  let ctrMode;          // instance of ctr mode
  let iv;               // initialization vector (16‑byte array)
  let inputBuffer;      // forge buffer containing plaintext
  let outputBuffer;     // forge buffer that will receive ciphertext

  beforeEach(function () {
    // 16‑byte IV – deterministic pattern for reproducibility
    iv = node_forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      iv.putByte(i);
    }

    // create a fresh CTR mode instance for each test
    ctrMode = new node_forge.cipher.modes.ctr({
      cipher: dummyCipher,
      blockSize: 16
    });

    // initialise the mode with the IV
    ctrMode.start({ iv: iv });

    // fresh buffers for every test
    inputBuffer = node_forge.util.createBuffer();
    outputBuffer = node_forge.util.createBuffer();
  });

  afterEach(function () {
    ctrMode = null;
    iv = null;
    inputBuffer = null;
    outputBuffer = null;
  });

  it('should XOR plaintext with the encrypted counter block (full block)', function () {
    // plaintext = 16 bytes: 0x00,0x01,...,0x0F
    for (let i = 0; i < 16; ++i) {
      inputBuffer.putByte(i);
    }

    // perform encryption; `finish` is true because we have a complete block
    ctrMode.encrypt(inputBuffer, outputBuffer, true);

    // Expected ciphertext: plaintext ^ counter (counter = IV = 0..15)
    const expected = node_forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      expected.putByte(i ^ i); // XOR of identical bytes yields 0
    }

    assert.strictEqual(
      outputBuffer.bytes(),
      expected.bytes(),
      'CTR encryption of a full block should XOR with the counter block'
    );
  });

  it('should handle partial blocks correctly', function () {
    // plaintext = 5 bytes: 0xAA,0xBB,0xCC,0xDD,0xEE
    const plain = [0xAA, 0xBB, 0xCC, 0xDD, 0xEE];
    plain.forEach(b => inputBuffer.putByte(b));

    // encrypt with `finish` true to force finalisation of the partial block
    ctrMode.encrypt(inputBuffer, outputBuffer, true);

    // Counter block (first 5 bytes of IV) = 0x00,0x01,0x02,0x03,0x04
    const expected = node_forge.util.createBuffer();
    plain.forEach((b, idx) => expected.putByte(b ^ idx));

    assert.strictEqual(
      outputBuffer.bytes(),
      expected.bytes(),
      'CTR encryption should correctly process partial blocks'
    );
  });

  it('encrypt – no input returns true and leaves output untouched', function () {
    const ret = ctrMode.encrypt(
      node_forge.util.createBuffer(''), // empty input
      outputBuffer,
      false
    );
    assert.strictEqual(ret, true);
    assert.strictEqual(outputBuffer.length(), 0);
  });
});
