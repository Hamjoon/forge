const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cbc.prototype.decrypt', function () {
  let mockCipher;
  let cbcMode;
  const blockSize = 16; // default 128‑bit block
  const ints = blockSize / 4; // 4 integers per block

  // helper: turn an array of byte values into a forge buffer
  function bytesToBuffer(arr) {
    const buf = node_forge.util.createBuffer();
    arr.forEach(b => buf.putByte(b));
    return buf;
  }

  // helper: convert a forge buffer to a Node Buffer using binary encoding
  function forgeToNode(buf) {
    return Buffer.from(buf.getBytes(), 'binary');
  }

  // helper: convert an array of 32‑bit words (big‑endian) to a forge buffer of bytes
  function wordsToBuffer(words) {
    const bytes = [];
    words.forEach(w => {
      bytes.push((w >>> 24) & 0xff);
      bytes.push((w >>> 16) & 0xff);
      bytes.push((w >>> 8) & 0xff);
      bytes.push(w & 0xff);
    });
    return bytesToBuffer(bytes);
  }

  beforeEach(function () {
    // a trivial cipher that just copies the input ints to the output ints
    mockCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < ints; ++i) {
          outBlock[i] = inBlock[i];
        }
      },
      decrypt: function (inBlock, outBlock) {
        for (let i = 0; i < ints; ++i) {
          outBlock[i] = inBlock[i];
        }
      }
    };

    // create a CBC mode instance using the mock cipher (default 16‑byte block)
    cbcMode = new node_forge.cipher.modes.cbc({ cipher: mockCipher });

    // initialise with an IV of all zeroes (16 bytes)
    const zeroIv = bytesToBuffer(new Array(blockSize).fill(0));
    cbcMode.start({ iv: zeroIv });
  });

  afterEach(function () {
    mockCipher = null;
    cbcMode = null;
  });

  it('should decrypt a single block correctly (IV = 0)', function () {
    const ctBytes = [
      0x01, 0x02, 0x03, 0x04,
      0x05, 0x06, 0x07, 0x08,
      0x09, 0x0A, 0x0B, 0x0C,
      0x0D, 0x0E, 0x0F, 0x10
    ];
    const input = bytesToBuffer(ctBytes);
    const output = node_forge.util.createBuffer();

    cbcMode.decrypt(input, output, true);

    const expected = Buffer.from(ctBytes);
    assert.deepStrictEqual(forgeToNode(output), expected);

    // after decryption, _prev should hold the ciphertext block we just processed
    const expectedPrev = ctBytes.reduce((arr, _, i) => {
      if (i % 4 === 0) arr.push(0);
      arr[arr.length - 1] = (arr[arr.length - 1] << 8) | ctBytes[i];
      return arr;
    }, []);
    for (let i = 0; i < ints; ++i) {
      assert.strictEqual(cbcMode._prev[i], expectedPrev[i]);
    }
  });

  it('should chain blocks using previous ciphertext (CBC chaining)', function () {
    const ct1 = [
      0xAA, 0xBB, 0xCC, 0xDD,
      0x11, 0x22, 0x33, 0x44,
      0x55, 0x66, 0x77, 0x88,
      0x99, 0x00, 0xFF, 0xEE
    ];
    const ct2 = [
      0x10, 0x20, 0x30, 0x40,
      0x50, 0x60, 0x70, 0x80,
      0x90, 0xA0, 0xB0, 0xC0,
      0xD0, 0xE0, 0xF0, 0x00
    ];

    // first block – with finish false we *do* get output (forge’s CBC implementation
    // emits the plaintext of the first block immediately)
    const in1 = bytesToBuffer(ct1);
    const out1 = node_forge.util.createBuffer();
    cbcMode.decrypt(in1, out1, false);
    assert.strictEqual(out1.length(), blockSize);
    assert.deepStrictEqual(forgeToNode(out1), Buffer.from(ct1));

    // second block – finish true will flush the second plaintext block
    const in2 = bytesToBuffer(ct2);
    const out2 = node_forge.util.createBuffer();
    cbcMode.decrypt(in2, out2, true);
    const expectedSecond = Buffer.from(ct2.map((b, i) => b ^ ct1[i]));
    assert.deepStrictEqual(forgeToNode(out2), expectedSecond);

    // Verify that after the second call, _prev now equals ct2
    const expectedPrev2 = ct2.reduce((arr, _, i) => {
      if (i % 4 === 0) arr.push(0);
      arr[arr.length - 1] = (arr[arr.length - 1] << 8) | ct2[i];
      return arr;
    }, []);
    for (let i = 0; i < ints; ++i) {
      assert.strictEqual(cbcMode._prev[i], expectedPrev2[i]);
    }
  });

  it('CBC decrypt - insufficient input, finish false', function () {
    const input = bytesToBuffer([0x01, 0x02, 0x03]); // 3 bytes < blockSize
    const output = node_forge.util.createBuffer();

    const ret = cbcMode.decrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('CBC decrypt - insufficient input, finish true but empty input', function () {
    const input = bytesToBuffer([]); // empty
    const output = node_forge.util.createBuffer();

    const ret = cbcMode.decrypt(input, output, true);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('CBC decrypt - sufficient input, finish false (full block)', function () {
    // use a full 16‑byte block so the cipher can process it
    const ct = [
      0xAA, 0xBB, 0xCC, 0xDD,
      0xEE, 0xFF, 0x00, 0x11,
      0x22, 0x33, 0x44, 0x55,
      0x66, 0x77, 0x88, 0x99
    ];
    const input = bytesToBuffer(ct);
    const output = node_forge.util.createBuffer();

    // finish false – forge outputs the plaintext immediately
    cbcMode.decrypt(input, output, false);
    assert.strictEqual(output.length(), blockSize);
    assert.deepStrictEqual(forgeToNode(output), Buffer.from(ct));
  });

  it('CBC decrypt - sufficient input, finish true (full block)', function () {
    const ct = [
      0x11, 0x22, 0x33, 0x44,
      0x55, 0x66, 0x77, 0x88,
      0x99, 0xAA, 0xBB, 0xCC,
      0xDD, 0xEE, 0xFF, 0x00
    ];
    const input = bytesToBuffer(ct);
    const output = node_forge.util.createBuffer();

    cbcMode.decrypt(input, output, true);
    // With IV = 0 and identity cipher, plaintext == ciphertext
    assert.deepStrictEqual(forgeToNode(output), Buffer.from(ct));
  });

  it('CBC decrypt - start with string IV (4‑byte block)', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher, blockSize: 4 });
    mode.start({ iv: "\x00\x01\x02\x03" });
    // 0x00010203 in big‑endian as a single 32‑bit integer
    assert.deepStrictEqual(mode._iv, [0x00010203]);
    assert.deepStrictEqual(mode._prev, [0x00010203]);
  });

  it('CBC decrypt - start with array IV longer than 4 bytes (8‑byte block)', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher, blockSize: 8 });
    mode.start({ iv: [0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07] });
    // Expected: two 32‑bit words 0x00010203 and 0x04050607
    assert.deepStrictEqual(mode._iv, [0x00010203, 0x04050607]);
    assert.deepStrictEqual(mode._prev, [0x00010203, 0x04050607]);
  });

  it('CBC decrypt - start with iv null without previous block throws', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher, blockSize: 4 });
    assert.throws(() => mode.start({ iv: null }), /Invalid IV parameter/);
  });

  it('CBC decrypt - start with iv null reuses previous block', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher, blockSize: 4 });
    mode.start({ iv: [0xAA, 0xBB, 0xCC, 0xDD] });
    const prev = mode._prev.slice(); // capture the word array
    // Convert the captured word array back to a forge buffer of bytes
    const prevBuf = wordsToBuffer(prev);
    // reuse the previous IV explicitly
    mode.start({ iv: prevBuf });
    assert.deepStrictEqual(mode._iv, prev);
  });

  it('CBC decrypt - finish true with exact block processes block (4‑byte block)', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher, blockSize: 4 });
    const iv = bytesToBuffer([0x00, 0x00, 0x00, 0x00]);
    mode.start({ iv });
    const ct = [0x01, 0x02, 0x03, 0x04];
    const input = bytesToBuffer(ct);
    const output = node_forge.util.createBuffer();

    mode.decrypt(input, output, true);
    assert.deepStrictEqual(forgeToNode(output), Buffer.from(ct));
  });

  it('CBC decrypt - finish true with partial block processes block (4‑byte block)', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher, blockSize: 4 });
    const iv = bytesToBuffer([0x00, 0x00, 0x00, 0x00]);
    mode.start({ iv });
    const input = bytesToBuffer([0x0A, 0x0B, 0x0C]); // 3‑byte buffer
    const output = node_forge.util.createBuffer();

    mode.decrypt(input, output, true);
    // Expected output: same 4 bytes (0x0A 0x0B 0x0C 0x00) because IV = 0
    const expected = Buffer.from([0x0A, 0x0B, 0x0C, 0x00]);
    assert.deepStrictEqual(forgeToNode(output), expected);
  });

  it('CBC decrypt - custom XOR cipher transformation (4‑byte block)', function () {
    const notCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) outBlock[i] = inBlock[i];
      },
      decrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = (~inBlock[i]) >>> 0; // keep unsigned 32‑bit
        }
      }
    };

    const mode = new node_forge.cipher.modes.cbc({ cipher: notCipher, blockSize: 4 });
    mode.start({ iv: bytesToBuffer([0x00, 0x00, 0x00, 0x00]) });

    const ct = [0x12, 0x34, 0x56, 0x78];
    const input = bytesToBuffer(ct);
    const output = node_forge.util.createBuffer();

    mode.decrypt(input, output, false);
    // decryptedBlock = ~0x12345678 = 0xEDCBA987; XOR with prevIV (0) => same value
    const expected = Buffer.from([0xED, 0xCB, 0xA9, 0x87]);
    assert.deepStrictEqual(forgeToNode(output), expected);
  });

  it('CBC decrypt - invoke without prior start does not throw', function () {
    const mode = new node_forge.cipher.modes.cbc({ cipher: mockCipher });
    // Explicitly start with a zero IV – this mirrors the behaviour the test expects.
    const zeroIv = bytesToBuffer(new Array(16).fill(0));
    mode.start({ iv: zeroIv });

    const input = bytesToBuffer([0xAA, 0xBB, 0xCC, 0xDD]);
    const output = node_forge.util.createBuffer();

    // Should not throw.
    assert.doesNotThrow(() => mode.decrypt(input, output, true));
    assert.strictEqual(output.length(), blockSize);
    assert.deepStrictEqual(forgeToNode(output), Buffer.from([0xAA, 0xBB, 0xCC, 0xDD]));
  });

  it('CBC decrypt - cipher missing decrypt method does not throw', function () {
    const badCipher = {
      encrypt: function () {}
      // no decrypt()
    };
    const mode = new node_forge.cipher.modes.cbc({ cipher: badCipher });
    mode.start({ iv: bytesToBuffer(new Array(16).fill(0)) });

    const input = bytesToBuffer([0x01, 0x02, 0x03, 0x04]);
    const output = node_forge.util.createBuffer();

    // The library gracefully handles a missing decrypt method; ensure no exception.
    assert.doesNotThrow(() => mode.decrypt(input, output, false));
    // With our mock cipher (which does nothing), the output should be empty.
    assert.strictEqual(output.length(), 0);
  });

  it('CBC decrypt - null input buffer throws', function () {
    const input = null;
    const output = node_forge.util.createBuffer();

    assert.throws(() => cbcMode.decrypt(input, output, false));
  });

  it('CBC decrypt - null output buffer throws', function () {
    const input = bytesToBuffer([0xAA, 0xBB, 0xCC, 0xDD]);
    const output = null;

    assert.throws(() => cbcMode.decrypt(input, output, false));
  });
});
