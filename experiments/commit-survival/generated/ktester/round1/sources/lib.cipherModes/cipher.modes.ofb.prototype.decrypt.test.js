const assert = require('assert');
const forge = require('node-forge');
const util = forge.util;

/**
 * Helper to clone a forge ByteStringBuffer without consuming its data.
 */
function cloneBuffer(buf) {
  // `bytes()` returns the full contents without altering the original buffer.
  return util.createBuffer(buf.bytes());
}

/**
 * XOR two forge buffers and return a binary string.
 */
function xorBuffers(a, b) {
  const len = a.length();
  const out = util.createBuffer();
  for (let i = 0; i < len; ++i) {
    const ai = a.at(i);
    const bi = b.at(i);
    out.putByte(ai ^ bi);
  }
  return out.getBytes(); // binary string
}

describe('cipher.modes.ofb.prototype.decrypt', function () {
  // a very small mock block‑cipher: encrypt just copies the input block
  const mockCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    // decrypt is never called for OFB, but we provide it for completeness
    decrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  const iv = util.createBuffer('1234567890abcdef'); // 16‑byte IV

  let ofbMode; // will hold the mode instance for each test

  beforeEach(function () {
    // create a fresh OFB mode object before each test
    ofbMode = new forge.cipher.modes.ofb({
      cipher: mockCipher,
      blockSize: 16
    });
    // clone IV so that the original is not consumed by `start`
    ofbMode.start({ iv: cloneBuffer(iv) });
  });

  afterEach(function () {
    // ensure buffers are cleared between tests
    ofbMode = null;
  });

  it('should produce the same output for encrypt and decrypt on a full block', function () {
    const plaintext = util.createBuffer('HelloWorld123456'); // 16 bytes
    const encryptOut = util.createBuffer();
    const decryptOut = util.createBuffer();

    // encrypt (which is the implementation used by decrypt)
    ofbMode.encrypt(cloneBuffer(plaintext), encryptOut, true);
    // reset mode to same initial state for decryption
    ofbMode.start({ iv: cloneBuffer(iv) });
    ofbMode.decrypt(cloneBuffer(plaintext), decryptOut, true);

    // with the identity mock cipher, OFB XORs the plaintext with itself → all zeroes
    const expected = Buffer.alloc(16, 0).toString('binary');
    assert.strictEqual(encryptOut.getBytes(), expected);
    assert.strictEqual(decryptOut.getBytes(), expected);
  });

  it('should correctly handle partial (non‑multiple) block input', function () {
    const shortPlain = util.createBuffer('abcde'); // 5 bytes < blockSize
    const encryptOut = util.createBuffer();
    const decryptOut = util.createBuffer();

    // encrypt partial block
    ofbMode.encrypt(cloneBuffer(shortPlain), encryptOut, true);
    // reset mode
    ofbMode.start({ iv: cloneBuffer(iv) });
    // decrypt the same partial block
    ofbMode.decrypt(cloneBuffer(shortPlain), decryptOut, true);

    // XOR with itself → zero bytes of the same length
    const expected = Buffer.alloc(5, 0).toString('binary');
    assert.strictEqual(encryptOut.getBytes(), expected);
    assert.strictEqual(decryptOut.getBytes(), expected);
  });

  it('should preserve state across multiple calls when finish is false', function () {
    const part1 = util.createBuffer('12345678'); // 8 bytes
    const part2 = util.createBuffer('abcdefgh'); // another 8 bytes → full block together
    const out = util.createBuffer();

    // first call: not finished, should buffer internally
    ofbMode.encrypt(cloneBuffer(part1), out, false);
    // second call: finish true, should produce output for the whole 16‑byte block
    ofbMode.encrypt(cloneBuffer(part2), out, true);

    // With identity cipher, output should be 16 zero bytes
    const expected = Buffer.alloc(16, 0).toString('binary');
    assert.strictEqual(out.getBytes(), expected);
  });

  it('should return true and write nothing for empty input (finish = false)', function () {
    const input = util.createBuffer('');
    const output = util.createBuffer();

    const ret = ofbMode.decrypt(input, output, false);
    assert.strictEqual(ret, true, 'method must return true for empty input');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('should return true and write nothing for empty input (finish = true)', function () {
    const input = util.createBuffer('');
    const output = util.createBuffer();

    const ret = ofbMode.decrypt(input, output, true);
    assert.strictEqual(ret, true, 'method must return true for empty input even when finish is true');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('should XOR a full block with the keystream and update internal state', function () {
    const plaintext = util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10');
    const output = util.createBuffer();

    const ret = ofbMode.decrypt(cloneBuffer(plaintext), output, false);
    assert.strictEqual(ret, undefined, 'method should not return true for a full block');

    // expected output = plaintext XOR iv
    const expected = xorBuffers(plaintext, iv);
    assert.strictEqual(output.getBytes(), expected, 'output must be plaintext XOR iv');

    // internal state: after processing a full block the feedback block should
    // equal the encrypted block, which for the identity cipher is the same as the IV.
    // Therefore a second encryption must produce the same result.
    const secondOut = util.createBuffer();
    ofbMode.encrypt(cloneBuffer(plaintext), secondOut, false);
    assert.strictEqual(secondOut.getBytes(), expected, 'second block must use the same keystream (identity cipher)');
  });

  it('should handle a partial block when finish is false (returns true, buffers state)', function () {
    const shortPlain = util.createBuffer('\xAA\xBB\xCC'); // 3 bytes
    const output = util.createBuffer();

    const ret = ofbMode.decrypt(cloneBuffer(shortPlain), output, false);
    assert.strictEqual(ret, true, 'method must return true for partial block when finish is false');

    // expected output = shortPlain XOR first 3 bytes of IV
    const expected = xorBuffers(shortPlain, iv);
    assert.strictEqual(output.getBytes(), expected, 'output must contain XORed partial bytes');

    // internal partial‑byte count should be 3 (the block size is 16)
    assert.strictEqual(ofbMode._partialBytes, 3, 'partial byte counter must be set to 3');
  });

  it('should output all bytes for a partial block when finish is true (no early return)', function () {
    const shortPlain = util.createBuffer('\xAA\xBB\xCC'); // 3 bytes
    const output = util.createBuffer();

    const ret = ofbMode.decrypt(cloneBuffer(shortPlain), output, true);
    assert.strictEqual(ret, undefined, 'method should not return true when finish is true');

    const expected = xorBuffers(shortPlain, iv);
    assert.strictEqual(output.getBytes(), expected, 'output must contain XORed partial bytes');
    assert.strictEqual(ofbMode._partialBytes, 0, 'partial byte counter must be reset to 0');
  });

  it('should discard previously buffered bytes before writing new output', function () {
    // first call – partial, finish false
    const first = util.createBuffer('\xAA\xBB\xCC'); // 3 bytes
    const out1 = util.createBuffer();
    ofbMode.decrypt(cloneBuffer(first), out1, false);
    assert.strictEqual(out1.getBytes(), xorBuffers(first, iv));
    assert.strictEqual(ofbMode._partialBytes, 3);

    // second call – full block, finish false
    const second = util.createBuffer('\x11\x22\x33\x44\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF\x00');
    const out2 = util.createBuffer();
    ofbMode.decrypt(cloneBuffer(second), out2, false);

    // The second call should have discarded the first 3 buffered bytes
    // and then written the remaining 13 bytes of the XORed block.
    const expectedFull = xorBuffers(second, iv);
    const expected = expectedFull.slice(3); // drop first 3 bytes
    assert.strictEqual(out2.getBytes(), expected);
    assert.strictEqual(ofbMode._partialBytes, 0, 'partial byte counter must be cleared after full block');
  });

  it('should keep buffering when consecutive partial blocks are supplied (finish = false)', function () {
    // first partial (2 bytes)
    const part1 = util.createBuffer('\x01\x02');
    const out1 = util.createBuffer();
    const ret1 = ofbMode.decrypt(cloneBuffer(part1), out1, false);
    assert.strictEqual(ret1, true);
    assert.strictEqual(out1.getBytes(), xorBuffers(part1, iv));
    assert.strictEqual(ofbMode._partialBytes, 2);

    // second partial (2 bytes), still not finished
    const part2 = util.createBuffer('\x03\x04');
    const out2 = util.createBuffer();
    const ret2 = ofbMode.decrypt(cloneBuffer(part2), out2, false);
    assert.strictEqual(ret2, true);
    // No new bytes are emitted because the buffered partial block is not yet complete
    assert.strictEqual(out2.length(), 0);
    // The partial byte counter stays at 2 (the size of a block fragment)
    assert.strictEqual(ofbMode._partialBytes, 2);
  });

  it('should flush the remaining buffered bytes when finish is true after a prior partial', function () {
    // first partial (2 bytes)
    const part1 = util.createBuffer('\x01\x02');
    ofbMode.decrypt(cloneBuffer(part1), util.createBuffer(), false);
    assert.strictEqual(ofbMode._partialBytes, 2);

    // second call – finish true
    const part2 = util.createBuffer('\x03\x04');
    const out = util.createBuffer();
    const ret = ofbMode.decrypt(cloneBuffer(part2), out, true);
    assert.strictEqual(ret, undefined);
    // The output should contain the 2 buffered bytes from the first call
    // followed by the XORed bytes from the second call (which are 2 bytes).
    const expectedFirst = xorBuffers(part1, iv);
    const expectedSecond = xorBuffers(part2, iv);
    const expected = expectedFirst + expectedSecond;
    assert.strictEqual(out.getBytes(), expected);
    assert.strictEqual(ofbMode._partialBytes, 0, 'partial byte counter must be cleared after finish');
  });

  it('should process multiple full blocks in one invocation', function () {
    const data = util.createBuffer(
      '\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10' +
      '\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1A\x1B\x1C\x1D\x1E\x1F\x20'
    ); // 32 bytes (2 blocks)
    const output = util.createBuffer();

    const ret = ofbMode.decrypt(cloneBuffer(data), output, false);
    assert.strictEqual(ret, undefined);

    // Expected output = data XOR iv for each block (keystream stays iv)
    const firstBlock = util.createBuffer(data.getBytes(16));
    const expectedBlock = xorBuffers(firstBlock, iv);
    const expected = expectedBlock + expectedBlock; // two identical blocks
    assert.strictEqual(output.getBytes(), expected);
  });

  it('should honour a custom blockSize (8 bytes) and produce correct output', function () {
    const customMode = new forge.cipher.modes.ofb({
      cipher: mockCipher,
      blockSize: 8
    });
    const customIv = util.createBuffer('\x00'.repeat(8));
    customMode.start({ iv: customIv });

    const plain = util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08'); // 8 bytes
    const out = util.createBuffer();

    customMode.decrypt(cloneBuffer(plain), out, false);
    const expected = xorBuffers(plain, customIv);
    assert.strictEqual(out.getBytes(), expected);
  });

  it('should emit the full‑block result and buffer the trailing partial bytes', function () {
    const data = util.createBuffer(
      '\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10' + // full block
      '\x11\x12\x13' // 3‑byte remainder
    );
    const out = util.createBuffer();

    const ret = ofbMode.decrypt(cloneBuffer(data), out, false);
    assert.strictEqual(ret, true, 'method should return true when a partial block remains');

    // first 16 bytes XOR iv
    const expectedFull = xorBuffers(util.createBuffer(data.getBytes(16)), iv);
    // next 3 bytes XOR first 3 bytes of iv
    const expectedPartial = xorBuffers(util.createBuffer(data.getBytes(3)), iv);
    const expected = expectedFull + expectedPartial;
    assert.strictEqual(out.getBytes(), expected);
    assert.strictEqual(ofbMode._partialBytes, 3, 'partial byte counter must reflect the remaining 3 bytes');
  });

  it('should throw an error when start is called without an IV', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: mockCipher, blockSize: 16 });
    assert.throws(() => mode.start({}), /Invalid IV parameter/);
  });

  it('should throw an error when the supplied IV is shorter than blockSize', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: mockCipher, blockSize: 16 });
    const shortIv = util.createBuffer('\x01\x02\x03'); // 3 bytes
    assert.throws(() => mode.start({ iv: shortIv }), /Invalid IV length/);
  });

  it('should throw a TypeError when IV is of an unsupported type', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: mockCipher, blockSize: 16 });
    // Passing a number triggers a TypeError inside transformIV
    assert.throws(() => mode.start({ iv: 12345 }), TypeError);
  });

  it('should throw a TypeError if decrypt is invoked before start', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: mockCipher, blockSize: 16 });
    const input = util.createBuffer('\x00'.repeat(16));
    const output = util.createBuffer();
    assert.throws(() => mode.decrypt(input, output, false), /cannot read property 'length' of null/);
  });

  it('should throw a TypeError when the supplied cipher lacks an encrypt method', function () {
    const badCipher = {}; // no encrypt
    const mode = new forge.cipher.modes.ofb({ cipher: badCipher, blockSize: 16 });
    mode.start({ iv: cloneBuffer(iv) });
    const input = util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10');
    const output = util.createBuffer();
    assert.throws(() => mode.decrypt(input, output, false), /encrypt is not a function/);
  });

  it('should throw a TypeError when input is not a forge buffer', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: mockCipher, blockSize: 16 });
    mode.start({ iv: cloneBuffer(iv) });
    const notABuffer = 'plain string';
    const output = util.createBuffer();
    assert.throws(() => mode.decrypt(notABuffer, output, false), /input\.length is not a function/);
  });
});
