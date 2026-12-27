const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ecb.prototype.pad', function () {
  let ecb;
  const blockSize = 16;

  // a minimal cipher stub – pad does not use encrypt/decrypt
  const dummyCipher = {
    encrypt: function () {},
    decrypt: function () {}
  };

  beforeEach(function () {
    // create a fresh ECB mode instance for each test
    ecb = new node_forge.cipher.modes.ecb({
      cipher: dummyCipher,
      blockSize: blockSize
    });
  });

  // -----------------------------------------------------------------
  // Test: full‑block padding when input length equals blockSize
  // -----------------------------------------------------------------
  it('should add a full block of padding when input length equals blockSize', function () {
    // 16‑byte input (exact block size)
    const input = node_forge.util.createBuffer();
    input.putBytes('A'.repeat(blockSize)); // any 16‑byte data

    const ret = ecb.pad(input, {}); // options not used
    assert.strictEqual(ret, true, 'pad should return true');

    // length should be original + blockSize
    assert.strictEqual(
      input.length(),
      blockSize * 2,
      `expected length ${blockSize * 2} after padding`
    );

    // the last block must be 0x10 (16) repeated 16 times
    const allBytes = input.bytes(); // whole buffer as a binary string
    const paddingBytes = allBytes.slice(-blockSize);
    for (let i = 0; i < paddingBytes.length; ++i) {
      assert.strictEqual(
        paddingBytes.charCodeAt(i),
        blockSize,
        `padding byte ${i} should be ${blockSize}`
      );
    }
  });

  // -----------------------------------------------------------------
  // Test: PKCS#7 padding when input length is less than blockSize
  // -----------------------------------------------------------------
  it('should add PKCS#7 padding when input length is less than blockSize', function () {
    const shortLen = 10; // any value < blockSize
    const paddingLen = blockSize - shortLen; // expected padding count

    const input = node_forge.util.createBuffer();
    input.putBytes('B'.repeat(shortLen)); // 10‑byte data

    const ret = ecb.pad(input, {});
    assert.strictEqual(ret, true, 'pad should return true');

    // total length should become exactly one block
    assert.strictEqual(
      input.length(),
      blockSize,
      `expected length ${blockSize} after padding`
    );

    // verify the padding bytes
    const allBytes = input.bytes();
    const paddingBytes = allBytes.slice(-paddingLen);
    for (let i = 0; i < paddingBytes.length; ++i) {
      assert.strictEqual(
        paddingBytes.charCodeAt(i),
        paddingLen,
        `padding byte ${i} should be ${paddingLen}`
      );
    }
  });

  // -----------------------------------------------------------------
  // Duplicate real‑buffer tests (kept for completeness)
  // -----------------------------------------------------------------
  it('adds a full block of padding when input length equals blockSize (real buffer)', function () {
    const input = node_forge.util.createBuffer();
    input.putBytes('A'.repeat(blockSize)); // 16‑byte data

    const ret = ecb.pad(input, {});
    assert.strictEqual(ret, true, 'pad should return true');

    // Length should be doubled (original + full padding block)
    assert.strictEqual(
      input.length(),
      blockSize * 2,
      'buffer length should be 32 after padding'
    );

    // Verify padding bytes are 0x10 (16) repeated.
    const bytes = input.bytes();
    const padding = bytes.slice(-blockSize);
    for (let i = 0; i < padding.length; ++i) {
      assert.strictEqual(
        padding.charCodeAt(i),
        blockSize,
        `padding byte ${i} should be ${blockSize}`
      );
    }
  });

  it('adds correct PKCS#7 padding for short input (real buffer)', function () {
    const shortLen = 10;
    const paddingLen = blockSize - shortLen;

    const input = node_forge.util.createBuffer();
    input.putBytes('B'.repeat(shortLen));

    const ret = ecb.pad(input, {});
    assert.strictEqual(ret, true, 'pad should return true');

    // Total length should be exactly one block.
    assert.strictEqual(
      input.length(),
      blockSize,
      `buffer length should be ${blockSize} after padding`
    );

    // Verify the padding bytes are the expected count.
    const bytes = input.bytes();
    const padding = bytes.slice(-paddingLen);
    for (let i = 0; i < padding.length; ++i) {
      assert.strictEqual(
        padding.charCodeAt(i),
        paddingLen,
        `padding byte ${i} should be ${paddingLen}`
      );
    }
  });
});
