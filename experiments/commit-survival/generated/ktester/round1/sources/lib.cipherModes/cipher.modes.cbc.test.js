const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cbc', function () {
  // dummy block cipher that simply copies the input block to the output block
  const dummyCipher = {
    encrypt(inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt(inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  let cbcMode;          // instance of the CBC mode under test
  let ivBuffer;        // initialization vector as a forge buffer
  let plainBuffer;     // plaintext input buffer
  let outputBuffer;    // buffer that will receive encrypted/decrypted data
  const blockSize = 16; // 128‑bit block size

  // Helper: create a forge buffer filled with sequential byte values starting at `start`
  function makeSequentialBuffer(start) {
    const buf = node_forge.util.createBuffer();
    for (let i = 0; i < blockSize; ++i) {
      buf.putByte((start + i) & 0xFF);
    }
    return buf;
  }

  // Helper: XOR two forge buffers (same length) and return a new buffer.
  // Missing bytes (when a buffer is shorter) are treated as 0.
  function xorBuffers(bufA, bufB) {
    const result = node_forge.util.createBuffer();
    for (let i = 0; i < blockSize; ++i) {
      const a = i < bufA.length() ? bufA.at(i) : 0;
      const b = i < bufB.length() ? bufB.at(i) : 0;
      result.putByte(a ^ b);
    }
    return result;
  }

  // Helper: create a forge buffer from an array of byte values
  function bufferFromBytes(arr) {
    const buf = node_forge.util.createBuffer();
    for (let i = 0; i < arr.length; ++i) {
      buf.putByte(arr[i]);
    }
    return buf;
  }

  before(function () {
    // Create a deterministic IV and plaintext that will be reused across tests
    ivBuffer = makeSequentialBuffer(0x00);      // 0x00,0x01,…,0x0F
    plainBuffer = makeSequentialBuffer(0x10);   // 0x10,0x11,…,0x1F
  });

  beforeEach(function () {
    // fresh mode instance for each test
    cbcMode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    outputBuffer = node_forge.util.createBuffer();
    // start the mode with the IV (pass as raw bytes string)
    cbcMode.start({ iv: ivBuffer.bytes() });
  });

  afterEach(function () {
    cbcMode = null;
    outputBuffer = null;
  });

  it('should encrypt a single block correctly (XOR with IV)', function () {
    // encrypt the plaintext (finish = true)
    const inBuf = node_forge.util.createBuffer(plainBuffer.bytes()); // clone
    cbcMode.encrypt(inBuf, outputBuffer, true);

    // Expected ciphertext = IV XOR plaintext (dummy cipher copies the XORed block)
    const expected = xorBuffers(ivBuffer, plainBuffer);
    assert.strictEqual(outputBuffer.length(), blockSize);
    assert.deepStrictEqual(outputBuffer.bytes(), expected.bytes());
  });

  it('should decrypt a single block correctly (XOR with previous ciphertext)', function () {
    // First encrypt to obtain a ciphertext block
    const cipherBuf = node_forge.util.createBuffer();
    const inBuf = node_forge.util.createBuffer(plainBuffer.bytes());
    cbcMode.encrypt(inBuf, cipherBuf, true);

    // Now create a fresh CBC instance for decryption and start with the same IV
    const cbcDecrypt = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    cbcDecrypt.start({ iv: ivBuffer.bytes() });

    // Decrypt the ciphertext (finish = true)
    const decryptedBuf = node_forge.util.createBuffer();
    cbcDecrypt.decrypt(node_forge.util.createBuffer(cipherBuf.bytes()), decryptedBuf, true);

    // Expected plaintext = ciphertext XOR IV (because dummy cipher just copies)
    const expectedPlain = xorBuffers(ivBuffer, cipherBuf);
    assert.strictEqual(decryptedBuf.length(), blockSize);
    assert.deepStrictEqual(decryptedBuf.bytes(), expectedPlain.bytes());
  });

  it('should throw an error when start is called with a null IV and no previous block', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => {
      mode.start({ iv: null });
    }, /Invalid IV parameter/);
  });

  it('should reuse the previous block when IV is null after a successful encrypt', function () {
    // First encrypt a block (this sets the internal _prev to the ciphertext)
    const inBuf = node_forge.util.createBuffer(plainBuffer.bytes());
    cbcMode.encrypt(inBuf, outputBuffer, true);

    // Create a new CBC instance, start with the same IV, encrypt once,
    // then start again with iv: null – it should reuse the last ciphertext.
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    mode.start({ iv: ivBuffer.bytes() });
    const out1 = node_forge.util.createBuffer();
    mode.encrypt(node_forge.util.createBuffer(plainBuffer.bytes()), out1, true); // first block

    // Now start with null IV – should reuse the previous ciphertext (out1)
    mode.start({ iv: null });
    const out2 = node_forge.util.createBuffer();
    mode.encrypt(node_forge.util.createBuffer(plainBuffer.bytes()), out2, true);

    // Verify that the second encryption used the ciphertext from the first encryption
    const expectedSecond = xorBuffers(out1, plainBuffer);
    assert.deepStrictEqual(out2.bytes(), expectedSecond.bytes());
  });

  it('accepts a valid IV supplied as a 16‑byte array', function () {
    const ivArray = [];
    for (let i = 0; i < blockSize; ++i) ivArray.push(i);
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    mode.start({ iv: ivArray });

    // expected integer array (big‑endian)
    const buf = bufferFromBytes(ivArray);
    const expected = [
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32()
    ];
    assert.deepStrictEqual(mode._iv, expected);
    assert.deepStrictEqual(mode._prev, expected);
  });

  it('accepts a valid IV supplied as a string', function () {
    const ivStr = '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f';
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    mode.start({ iv: ivStr });

    const buf = node_forge.util.createBuffer(ivStr);
    const expected = [
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32()
    ];
    assert.deepStrictEqual(mode._iv, expected);
    assert.deepStrictEqual(mode._prev, expected);
  });

  it('throws when iv is null and no previous block exists', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start({ iv: null }), /Invalid IV parameter/);
  });

  it('throws when iv property is missing', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start({}), /Invalid IV parameter/);
  });

  it('throws when iv is a short array (length < blockSize)', function () {
    const shortArray = [0, 1, 2, 3];
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    // The implementation calls iv.length as a function, which throws.
    assert.throws(() => mode.start({ iv: shortArray }), /iv\.length is not a function/);
  });

  it('throws TypeError when start is called with undefined', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    // node‑forge throws a TypeError about reading property 'iv' of undefined
    assert.throws(() => mode.start(undefined), /Cannot read properties.*'iv'.*undefined/);
  });

  it('throws TypeError when start is called with null', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    // node‑forge throws a TypeError about reading property 'iv' of null
    assert.throws(() => mode.start(null), /Cannot read properties.*'iv'.*null/);
  });

  it('throws TypeError when start is called with a number', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start(12345), /Cannot use 'in' operator to search for 'iv' in 12345/);
  });

  it('throws when iv string is too short', function () {
    const shortStr = '\x00\x01\x02\x03\x04\x05\x06\x07';
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start({ iv: shortStr }), /Invalid IV length; got 8 bytes and expected 16 bytes/);
  });

  it('throws when iv buffer is too short', function () {
    // Build a proper forge buffer of length 8
    const shortBuf = node_forge.util.createBuffer();
    shortBuf.putBytes('\x00\x01\x02\x03\x04\x05\x06\x07');
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start({ iv: shortBuf }), /Invalid IV length; got 8 bytes and expected 16 bytes/);
  });

  it('throws TypeError when iv is an array of length 2 (<=4)', function () {
    const badArray = [0, 1];
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start({ iv: badArray }), /iv\.length is not a function/);
  });

  it('throws TypeError when iv is a number', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    assert.throws(() => mode.start({ iv: 0xdeadbeef }), /iv\.length is not a function/);
  });

  it('returns true and writes nothing when input < blockSize and finish = false', function () {
    const shortIn = makeSequentialBuffer(0x20);
    shortIn.truncate(blockSize - 8); // keep only 8 bytes
    const result = cbcMode.encrypt(shortIn, outputBuffer, false);
    assert.strictEqual(result, true);
    assert.strictEqual(outputBuffer.length(), 0);
  });

  it('processes a final partial block when finish = true', function () {
    const shortIn = makeSequentialBuffer(0x20);
    shortIn.truncate(blockSize - 8); // 8‑byte input
    // clone via bytes because forge buffers have no clone()
    const clone = node_forge.util.createBuffer(shortIn.bytes());
    cbcMode.encrypt(clone, outputBuffer, true);
    // Expected ciphertext = IV XOR (input padded with zeros)
    const padded = node_forge.util.createBuffer();
    padded.putBytes(shortIn.bytes());
    padded.fillWithByte(0, blockSize - shortIn.length()); // pad missing bytes with 0
    const expected = xorBuffers(ivBuffer, padded);
    assert.strictEqual(outputBuffer.length(), blockSize);
    assert.deepStrictEqual(outputBuffer.bytes(), expected.bytes());
  });

  it('returns true and writes nothing for zero‑length input with finish = false', function () {
    const empty = node_forge.util.createBuffer();
    const result = cbcMode.encrypt(empty, outputBuffer, false);
    assert.strictEqual(result, true);
    assert.strictEqual(outputBuffer.length(), 0);
  });

  it('encrypts a full block correctly when finish = true', function () {
    cbcMode.encrypt(node_forge.util.createBuffer(plainBuffer.bytes()), outputBuffer, true);
    const expected = xorBuffers(ivBuffer, plainBuffer);
    assert.deepStrictEqual(outputBuffer.bytes(), expected.bytes());
  });

  it('processes two full blocks sequentially (first block only)', function () {
    const doublePlain = node_forge.util.createBuffer();
    doublePlain.putBytes(plainBuffer.bytes());
    doublePlain.putBytes(plainBuffer.bytes()); // same block twice
    // Use finish = true so the first block is emitted
    cbcMode.encrypt(doublePlain, outputBuffer, true);
    // First block: IV XOR plain
    const first = xorBuffers(ivBuffer, plainBuffer);
    const expected = node_forge.util.createBuffer();
    expected.putBytes(first.bytes());
    assert.deepStrictEqual(outputBuffer.bytes(), expected.bytes());
  });

  it('throws when encrypt is called before start (no _prev)', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    const buf = node_forge.util.createBuffer(plainBuffer.bytes());
    // node‑forge throws a TypeError when trying to read property '0' of undefined
    assert.throws(() => mode.encrypt(buf, outputBuffer, true), /Cannot read properties.*'0'/);
  });

  it('throws when cipher is missing', function () {
    const mode = new node_forge.cipher.modes.cbc({
      blockSize: blockSize // no cipher supplied
    });
    mode.start({ iv: ivBuffer.bytes() });
    // node‑forge throws a TypeError when trying to read 'encrypt' of undefined
    assert.throws(() => mode.encrypt(node_forge.util.createBuffer(plainBuffer.bytes()), outputBuffer, true), /Cannot read properties.*'encrypt'/);
  });

  it('throws when input buffer lacks getInt32 method', function () {
    const badInput = { length: () => blockSize };
    assert.throws(() => cbcMode.encrypt(badInput, outputBuffer, true), /input\.getInt32 is not a function/);
  });

  it('decrypts a full block correctly', function () {
    // encrypt first to obtain ciphertext
    const cipherBuf = node_forge.util.createBuffer();
    cbcMode.encrypt(node_forge.util.createBuffer(plainBuffer.bytes()), cipherBuf, true);

    // fresh decryptor
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    mode.start({ iv: ivBuffer.bytes() });
    mode.decrypt(node_forge.util.createBuffer(cipherBuf.bytes()), outputBuffer, false);

    const expected = xorBuffers(ivBuffer, cipherBuf);
    assert.deepStrictEqual(outputBuffer.bytes(), expected.bytes());
  });

  it('processes two full ciphertext blocks sequentially', function () {
    // encrypt two blocks
    const doublePlain = node_forge.util.createBuffer();
    doublePlain.putBytes(plainBuffer.bytes());
    doublePlain.putBytes(plainBuffer.bytes());
    const cipherBuf = node_forge.util.createBuffer();
    cbcMode.encrypt(doublePlain, cipherBuf, true);

    // decrypt with fresh instance
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    mode.start({ iv: ivBuffer.bytes() });
    mode.decrypt(node_forge.util.createBuffer(cipherBuf.bytes()), outputBuffer, false);

    // Expected plaintext = original doublePlain
    assert.deepStrictEqual(outputBuffer.bytes(), doublePlain.bytes());
  });

  it('throws when decrypt is called before start (no _prev)', function () {
    const mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    const buf = node_forge.util.createBuffer(plainBuffer.bytes());
    // node‑forge throws a TypeError when trying to read property '0' of undefined
    assert.throws(() => mode.decrypt(buf, outputBuffer, true), /Cannot read properties.*'0'/);
  });

  it('adds a full block of padding when input length equals blockSize', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes()); // 16 bytes
    cbcMode.pad(buf, {});
    assert.strictEqual(buf.length(), blockSize * 2);
    // last 16 bytes should be 0x10
    for (let i = blockSize; i < blockSize * 2; ++i) {
      assert.strictEqual(buf.at(i), 0x10);
    }
  });

  it('adds correct padding when input is shorter than blockSize', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes().substring(0, 10)); // 10 bytes
    cbcMode.pad(buf, {});
    assert.strictEqual(buf.length(), blockSize);
    // last 6 bytes should be 0x06
    for (let i = 10; i < blockSize; ++i) {
      assert.strictEqual(buf.at(i), 0x06);
    }
  });

  it('adds a full block of padding for zero‑length input', function () {
    const buf = node_forge.util.createBuffer();
    cbcMode.pad(buf, {});
    assert.strictEqual(buf.length(), blockSize);
    for (let i = 0; i < blockSize; ++i) {
      assert.strictEqual(buf.at(i), 0x10);
    }
  });

  it('adds a single padding byte when input is one byte short', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes().substring(0, 15)); // 15 bytes
    cbcMode.pad(buf, {});
    assert.strictEqual(buf.length(), blockSize);
    assert.strictEqual(buf.at(15), 0x01);
  });

  it('returns false when overflow > 0', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes());
    const result = cbcMode.unpad(buf, { overflow: 1 });
    assert.strictEqual(result, false);
  });

  it('returns false when padding count exceeds blockSize<<2', function () {
    const buf = node_forge.util.createBuffer();
    // fill with 15 zero bytes then a bad padding count 0x50
    for (let i = 0; i < blockSize - 1; ++i) {
      buf.putByte(0);
    }
    buf.putByte(0x50);
    const result = cbcMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, false);
  });

  it('truncates valid padding (0x04) correctly', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes().substring(0, 12)); // 12 bytes of data
    buf.fillWithByte(0x04, 4); // add four 0x04 padding bytes
    const result = cbcMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 12);
  });

  it('leaves buffer unchanged when padding byte is 0x00', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes());
    // replace last byte with 0x00 (no padding)
    const bytes = buf.bytes().slice(0, -1) + '\x00';
    const newBuf = node_forge.util.createBuffer(bytes);
    const result = cbcMode.unpad(newBuf, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.strictEqual(newBuf.length(), blockSize);
  });

  it('removes an entire block when padding byte equals blockSize (0x10)', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes());
    buf.fillWithByte(0x10, blockSize); // full block of padding
    const result = cbcMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, true);
    // After removing the padding block, only the original data block remains
    assert.strictEqual(buf.length(), blockSize);
  });

  it('truncates 5‑byte padding correctly', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes(plainBuffer.bytes().substring(0, 11)); // 11 bytes of data
    buf.fillWithByte(0x05, 5); // add five 0x05 padding bytes
    const result = cbcMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 11);
  });
});
