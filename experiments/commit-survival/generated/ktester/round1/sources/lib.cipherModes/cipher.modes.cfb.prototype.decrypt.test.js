const assert = require('assert');
const forge = require('node-forge');

const modes = forge.cipher.modes;

// a dummy cipher that "encrypts" any block to all‑zero bytes
const dummyCipher = {
  encrypt: function (input, output) {
    // `input` may be a forge ByteStringBuffer, a Node Buffer, or a string.
    let len;
    if (input && typeof input.length === 'function') {
      // forge ByteStringBuffer
      len = input.length();
    } else if (input && typeof input.length === 'number') {
      // Node Buffer, Uint8Array, etc.
      len = input.length;
    } else if (typeof input === 'string') {
      len = input.length;
    } else {
      len = 0;
    }
    // write `len` zero bytes to the output buffer
    output.putBytes('\x00'.repeat(len));
  }
};

describe('cipher.modes.cfb.prototype.decrypt', function () {
  // shared test data
  let keyStr;      // raw key bytes as a string
  let ivStr;       // raw iv bytes as a string
  let plainStr;   // original plaintext as a plain string
  let plaintext;  // Forge byte buffer (used for encryption)
  let ciphertext; // Forge byte buffer (produced each beforeEach)

  // Helper to convert a string to a Forge byte buffer
  const strToBuffer = (str) => forge.util.createBuffer(str, 'utf8');

  before(function () {
    // Deterministic key/IV (hex → raw bytes string)
    keyStr = forge.util.hexToBytes('00112233445566778899aabbccddeeff');
    ivStr = forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10');

    // Example plaintext (multiple of block size and also a non‑multiple case)
    plainStr = 'The quick brown fox jumps over the lazy dog';
    plaintext = strToBuffer(plainStr);
  });

  beforeEach(function () {
    // Encrypt the plaintext using CFB mode – this will exercise the
    // internal `encrypt` implementation which in turn uses the same mode
    // object we want to test.
    const encryptor = forge.cipher.createCipher('AES-CFB', keyStr);
    encryptor.start({ iv: forge.util.createBuffer(ivStr, 'raw') });
    encryptor.update(plaintext);
    encryptor.finish();
    ciphertext = encryptor.output; // Forge byte buffer

    // Clone to avoid side‑effects (Forge reuses buffers)
    ciphertext = forge.util.createBuffer(ciphertext.getBytes());
  });

  afterEach(function () {
    ciphertext = null;
  });

  after(function () {
    keyStr = null;
    ivStr = null;
    plaintext = null;
    plainStr = null;
  });

  it('should correctly decrypt data encrypted with CFB mode', function () {
    // Create a decipher using the same key and IV
    const decipher = forge.cipher.createDecipher('AES-CFB', keyStr);
    decipher.start({ iv: forge.util.createBuffer(ivStr, 'raw') });
    decipher.update(ciphertext);
    const ok = decipher.finish();

    // The high‑level API should report success
    assert.strictEqual(ok, true, 'Decipher.finish() should return true');

    // The output of the decipher must match the original plaintext
    const decrypted = decipher.output;
    assert.strictEqual(
      decrypted.getBytes(),
      plainStr,
      'Decrypted output should equal original plaintext'
    );
  });

  it('should handle partial (non‑block‑aligned) input correctly', function () {
    // Create a short plaintext that is not a multiple of the block size
    const shortPlain = strToBuffer('ABC'); // 3 bytes

    // Encrypt the short plaintext
    const enc = forge.cipher.createCipher('AES-CFB', keyStr);
    enc.start({ iv: forge.util.createBuffer(ivStr, 'raw') });
    enc.update(shortPlain);
    enc.finish();
    const shortCipher = forge.util.createBuffer(enc.output.getBytes());

    // Decrypt the short ciphertext
    const dec = forge.cipher.createDecipher('AES-CFB', keyStr);
    dec.start({ iv: forge.util.createBuffer(ivStr, 'raw') });
    dec.update(shortCipher);
    const ok = dec.finish();

    assert.strictEqual(ok, true, 'Decipher.finish() should succeed for short input');
    assert.strictEqual(
      dec.output.getBytes(),
      shortPlain.getBytes(),
      'Decrypted short output should equal original short plaintext'
    );
  });

  it('CFB mode – decrypt – early‑exit when no input', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });

    const input = forge.util.createBuffer(); // empty
    const output = forge.util.createBuffer();
    const ret = mode.decrypt(input, output, false);

    // The method should return true and must not modify the output.
    assert.strictEqual(ret, true, 'decrypt should return true for empty input');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('CFB mode – decrypt – full‑block processing (no prior partial bytes)', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });

    const input = forge.util.createBuffer('\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1a\x1b\x1c\x1d\x1e\x1f', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // Since dummyCipher encrypts to all‑zero, output must equal the input bytes.
    assert.strictEqual(output.bytes(), input.bytes(),
      'output should be XOR of input with zeroed encrypted IV (i.e. equal to input)');

    // After a full block the internal _inBlock must hold the raw ciphertext.
    const expectedInts = [0x10111213, 0x14151617, 0x18191a1b, 0x1c1d1e1f];
    assert.deepStrictEqual(mode._inBlock, expectedInts,
      '_inBlock should be updated with the raw ciphertext block');
  });

  it('CFB mode – decrypt – first partial block, finish = false', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });

    const input = forge.util.createBuffer('\x01\x02\x03\x04', 'raw'); // 4 bytes
    const output = forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);

    // According to the implementation `partialBytes` becomes 4 and the method
    // returns true (early‑exit). No bytes are written because the previous
    // partial count is 0.
    assert.strictEqual(ret, true, 'decrypt should return true for early partial block');
    assert.strictEqual(output.length(), 0, 'output must stay empty for the first partial call');
    assert.strictEqual(mode._partialBytes, 4, '_partialBytes should be set to the computed partial bytes');
  });

  it('CFB mode – decrypt – continuation of a partial block, finish = false', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    // Simulate a previous call that left 12 bytes buffered
    mode._partialBytes = 12;
    mode._partialOutput = forge.util.createBuffer();

    const input = forge.util.createBuffer(
      '\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f\x10\x11\x12\x13\x14', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // After processing, only the remaining 4 bytes should be emitted.
    assert.strictEqual(output.bytes().length, 4,
      'output should contain the 4 bytes that complete the previous partial block');
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes must be reset to 0');
  });

  it('CFB mode – decrypt – final partial block, finish = true', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });

    const input = forge.util.createBuffer('\xaa\xbb\xcc\xdd', 'raw'); // 4 bytes
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // All 4 bytes must be emitted because finish === true.
    assert.strictEqual(output.bytes().length, 4,
      'output should contain all 4 bytes of the final partial block');
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes must be cleared after final block');
  });

  it('CFB mode – decrypt – full block after previous partial block (partialBytes > 0)', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    mode._partialBytes = 8;
    mode._partialOutput = forge.util.createBuffer();

    const input = forge.util.createBuffer(
      '\x20\x21\x22\x23\x24\x25\x26\x27\x28\x29\x2a\x2b\x2c\x2d\x2e\x2f', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // 8 bytes were already buffered, so the remaining 8 bytes are emitted.
    assert.strictEqual(output.bytes().length, 8,
      'output should contain the 8 bytes that complete the previous partial block');
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes must be reset to 0');
  });

  it('CFB mode – decrypt – full‑block processing with finish = true (no prior partial bytes)', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });

    const input = forge.util.createBuffer('\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1a\x1b\x1c\x1d\x1e\x1f', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // With a zeroed encrypted IV the output must equal the input.
    assert.strictEqual(output.bytes(), input.bytes(),
      'output should be the XOR of input with zeroed encrypted IV (i.e. equal to input)');
  });

  it('CFB mode – decrypt – full‑block after previous partial block with finish = true', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    mode._partialBytes = 6;
    mode._partialOutput = forge.util.createBuffer();

    const input = forge.util.createBuffer(
      '\x20\x21\x22\x23\x24\x25\x26\x27\x28\x29\x2a\x2b\x2c\x2d\x2e\x2f', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // 6 bytes were buffered; the remaining 10 bytes are emitted.
    assert.strictEqual(output.bytes().length, 10,
      'output should contain the 10 bytes that complete the previous partial block');
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes must be cleared after final block');
  });

  it('CFB mode – decrypt – final partial block when previous partial bytes exist (finish = true)', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    mode._partialBytes = 5;
    mode._partialOutput = forge.util.createBuffer();

    const input = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08', 'raw'); // 8 bytes
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // 5 bytes were already buffered, leaving 3 new bytes.
    assert.strictEqual(output.bytes().length, 3,
      'output should contain the 3 bytes that complete the previous partial block');
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes must be cleared after final block');
  });

  it('CFB mode – decrypt – full‑block processing with custom blockSize (8 bytes)', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 8 });
    mode.start({ iv: forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77', 'raw') });

    const input = forge.util.createBuffer('\xaa\xbb\xcc\xdd\xee\xff\x00\x11', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // Zeroed encrypted IV => output must equal input.
    assert.strictEqual(output.bytes(), input.bytes(),
      'output should equal the input for a zero‑encrypted IV with blockSize 8');
  });

  it('CFB mode – decrypt – internal _inBlock update after full block', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });

    const input = forge.util.createBuffer('\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1a\x1b\x1c\x1d\x1e\x1f', 'raw');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    const expected = [0x10111213, 0x14151617, 0x18191a1b, 0x1c1d1e1f];
    assert.deepStrictEqual(mode._inBlock, expected,
      '_inBlock must contain the raw ciphertext block after decryption');
  });

  it('CFB mode – decrypt – call without start (null _inBlock)', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 }); // start NOT called
    const input = forge.util.createBuffer('\x01\x02\x03\x04', 'raw');
    const output = forge.util.createBuffer();

    assert.throws(() => {
      mode.decrypt(input, output, false);
    });
  });

  it('CFB mode – decrypt – null input buffer', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    const output = forge.util.createBuffer();

    assert.throws(() => {
      mode.decrypt(null, output, false);
    });
  });

  it('CFB mode – decrypt – null output buffer', function () {
    const mode = new modes.cfb({ cipher: dummyCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    const input = forge.util.createBuffer('\x01\x02\x03\x04', 'raw');

    assert.throws(() => {
      mode.decrypt(input, null, false);
    });
  });

  it('CFB mode – decrypt – cipher object missing encrypt method', function () {
    const badCipher = {}; // no encrypt()
    const mode = new modes.cfb({ cipher: badCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    const input = forge.util.createBuffer('\x01\x02\x03\x04', 'raw');
    const output = forge.util.createBuffer();

    assert.throws(() => {
      mode.decrypt(input, output, false);
    });
  });

  it('CFB mode – decrypt – cipher.encrypt throws its own error', function () {
    const badCipher = {
      encrypt: function () {
        throw new Error('cipher failure');
      }
    };
    const mode = new modes.cfb({ cipher: badCipher, blockSize: 16 });
    mode.start({ iv: forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw') });
    const input = forge.util.createBuffer('\x01\x02\x03\x04', 'raw');
    const output = forge.util.createBuffer();

    assert.throws(() => {
      mode.decrypt(input, output, false);
    }, /cipher failure/);
  });
});
