const assert = require('assert');
const forge = require('node-forge');
const cfbMode = forge.cipher.modes.cfb;

/**
 * Simple mock block‑cipher that just copies its input to the output.
 * This lets us focus on testing the CFB mode logic (XOR with the
 * previous ciphertext/IV) without pulling in a real AES implementation.
 */
function MockCipher() {}
MockCipher.prototype.encrypt = function (inBlock, outBlock) {
  // copy 32‑bit integers
  for (let i = 0; i < inBlock.length; ++i) {
    outBlock[i] = inBlock[i];
  }
};
MockCipher.prototype.decrypt = MockCipher.prototype.encrypt; // identical for this mock

function IdentityMockCipher() {}
IdentityMockCipher.prototype.encrypt = function (inBlock, outBlock) {
  for (let i = 0; i < inBlock.length; ++i) {
    outBlock[i] = inBlock[i];
  }
};
IdentityMockCipher.prototype.decrypt = IdentityMockCipher.prototype.encrypt;

function InvertMockCipher() {}
InvertMockCipher.prototype.encrypt = function (inBlock, outBlock) {
  for (let i = 0; i < inBlock.length; ++i) {
    outBlock[i] = inBlock[i] ^ 0xFFFFFFFF;
  }
};
InvertMockCipher.prototype.decrypt = InvertMockCipher.prototype.encrypt;

/**
 * Helper that XORs two buffers byte‑by‑byte and returns a new buffer.
 */
function xorBuffers(bufA, bufB) {
  const out = forge.util.createBuffer();
  const len = Math.min(bufA.length(), bufB.length());
  for (let i = 0; i < len; ++i) {
    out.putByte(bufA.at(i) ^ bufB.at(i));
  }
  return out;
}

/**
 * Helper that builds a forge buffer from an array of byte values.
 */
function bufferFromBytes(arr) {
  const b = forge.util.createBuffer();
  arr.forEach(v => b.putByte(v));
  return b;
}

/* -------------------------------------------------------------------------- */
/*  Test data                                                               */
/* -------------------------------------------------------------------------- */
const blockSize = 16; // default block size used by the mode
const ivPattern = [
  0xff, 0xee, 0xdd, 0xcc, 0xbb, 0xaa, 0x99, 0x88,
  0x77, 0x66, 0x55, 0x44, 0x33, 0x22, 0x11, 0x00
];
const ivBytes = bufferFromBytes(ivPattern); // 16‑byte IV as a forge buffer

describe('cipher.modes.cfb', function () {
  let mode;          // instance of the CFB mode under test
  let mockCipher;    // our mock block cipher

  beforeEach(function () {
    mockCipher = new MockCipher();
    mode = new cfbMode({ cipher: mockCipher, blockSize: blockSize });
    // start the mode with the IV we prepared
    mode.start({ iv: ivBytes.bytes() });
  });

  afterEach(function () {
    mode = null;
    mockCipher = null;
  });

  it('should encrypt a full block correctly (XOR with IV)', function () {
    const plain = bufferFromBytes([...Array(blockSize).keys()]); // 0x00 … 0x0F
    const expected = xorBuffers(plain, ivBytes);

    // encrypt – note that `encrypt` consumes the input buffer
    const plainCopy = bufferFromBytes([...Array(blockSize).keys()]);
    const output = forge.util.createBuffer();
    mode.encrypt(plainCopy, output, true);

    assert.strictEqual(output.bytes(), expected.bytes(),
      'Ciphertext does not match expected XOR of plaintext and IV');
  });

  it('should decrypt a full block correctly (XOR with IV)', function () {
    // encrypt first
    const plain = bufferFromBytes([...Array(blockSize).keys()]);
    const encOut = forge.util.createBuffer();
    mode.encrypt(bufferFromBytes([...Array(blockSize).keys()]), encOut, true);

    // reset for decryption
    mode.start({ iv: ivBytes.bytes() });

    const decOut = forge.util.createBuffer();
    mode.decrypt(forge.util.createBuffer(encOut.bytes()), decOut, true);

    assert.strictEqual(decOut.bytes(), plain.bytes(),
      'Decrypted plaintext does not match original plaintext');
  });

  it('should encrypt a partial block correctly', function () {
    const partialPlain = bufferFromBytes([0x10, 0x20, 0x30, 0x40, 0x50]);
    const expected = xorBuffers(partialPlain, bufferFromBytes(ivPattern.slice(0, 5)));

    const output = forge.util.createBuffer();
    mode.encrypt(bufferFromBytes([0x10, 0x20, 0x30, 0x40, 0x50]), output, false);

    assert.strictEqual(output.bytes(), expected.bytes(),
      'Partial‑block ciphertext does not match expected XOR result');
  });

  it('should handle successive partial and remaining data to form a full block', function () {
    // first 5 bytes
    const firstPart = bufferFromBytes([0x01, 0x02, 0x03, 0x04, 0x05]);
    const out1 = forge.util.createBuffer();
    mode.encrypt(firstPart, out1, false);

    // remaining 11 bytes
    const secondPart = bufferFromBytes(
      Array.from({ length: 11 }, (_, i) => i + 0x06) // 0x06 … 0x10
    );
    const out2 = forge.util.createBuffer();
    mode.encrypt(secondPart, out2, true);

    const fullCipher = forge.util.createBuffer();
    fullCipher.putBytes(out1.bytes());
    fullCipher.putBytes(out2.bytes());

    const originalPlain = bufferFromBytes(
      Array.from({ length: 16 }, (_, i) => i + 0x01) // 0x01 … 0x10
    );
    const expectedFull = xorBuffers(originalPlain, ivBytes);

    assert.strictEqual(fullCipher.bytes(), expectedFull.bytes(),
      'Ciphertext after two partial writes does not equal full‑block XOR result');
  });

  it('start() without IV should throw "Invalid IV parameter."', function () {
    const m = new cfbMode({ cipher: mockCipher });
    assert.throws(() => m.start({}), /Invalid IV parameter/);
  });

  it('start() with a valid 16‑byte IV should initialise without error', function () {
    const m = new cfbMode({ cipher: mockCipher });
    assert.doesNotThrow(() => m.start({ iv: ivBytes.bytes() }));
    assert.ok(Array.isArray(m._iv));
    assert.ok(Array.isArray(m._inBlock));
    assert.strictEqual(m._partialBytes, 0);
  });

  it('start() with short IV should throw length error', function () {
    const shortIv = bufferFromBytes([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07]);
    const m = new cfbMode({ cipher: mockCipher });
    assert.throws(() => m.start({ iv: shortIv.bytes() }), /Invalid IV length/);
  });

  it('start() accepts IV as hex string', function () {
    const hexStr = '00112233445566778899aabbccddeeff';
    const m = new cfbMode({ cipher: mockCipher });
    assert.doesNotThrow(() => m.start({ iv: hexStr }));
    assert.ok(Array.isArray(m._iv));
  });

  it('start() accepts IV as array longer than blockSize (truncates)', function () {
    const longArray = [
      0x00,0x11,0x22,0x33,0x44,0x55,0x66,0x77,
      0x88,0x99,0xaa,0xbb,0xcc,0xdd,0xee,0xff,
      0x10,0x20,0x30,0x40
    ];
    const m = new cfbMode({ cipher: mockCipher });
    assert.doesNotThrow(() => m.start({ iv: longArray }));
    const expected = bufferFromBytes(longArray.slice(0, 16));
    assert.strictEqual(forge.util.createBuffer(m._iv).bytes(), expected.bytes());
  });

  it('start() with unsupported IV type (number) should throw TypeError', function () {
    const m = new cfbMode({ cipher: mockCipher });
    assert.throws(() => m.start({ iv: 12345 }), TypeError);
  });

  it('start() with IV array of length <=4 should throw TypeError', function () {
    const shortArray = [0x00, 0x01, 0x02, 0x03];
    const m = new cfbMode({ cipher: mockCipher });
    assert.throws(() => m.start({ iv: shortArray }), TypeError);
  });

  it('encrypt() with empty input should return true and produce no output', function () {
    const input = forge.util.createBuffer(); // length 0
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('encrypt() full block (identity mock) – XOR with IV', function () {
    const plain = bufferFromBytes([...Array(16).keys()]);
    const expected = xorBuffers(plain, ivBytes);
    const out = forge.util.createBuffer();
    mode.encrypt(bufferFromBytes([...Array(16).keys()]), out, true);
    assert.strictEqual(out.bytes(), expected.bytes());
  });

  it('encrypt() full block (invert mock) – XOR with encrypted IV', function () {
    const invertCipher = new InvertMockCipher();
    const m = new cfbMode({ cipher: invertCipher, blockSize });
    m.start({ iv: ivBytes.bytes() });

    const plain = bufferFromBytes([...Array(16).keys()]);
    const out = forge.util.createBuffer();
    m.encrypt(bufferFromBytes([...Array(16).keys()]), out, true);

    // encrypted IV = IV ^ 0xFFFFFFFF (per 32‑bit word)
    const encryptedIv = forge.util.createBuffer();
    for (let i = 0; i < ivPattern.length; i += 4) {
      const word = (
        (ivPattern[i] << 24) |
        (ivPattern[i + 1] << 16) |
        (ivPattern[i + 2] << 8) |
        ivPattern[i + 3]
      ) ^ 0xFFFFFFFF;
      encryptedIv.putInt32(word);
    }
    const expected = xorBuffers(plain, encryptedIv);
    assert.strictEqual(out.bytes(), expected.bytes());
  });

  it('encrypt() partial block (identity mock) – not finished', function () {
    const partial = bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]);
    const out = forge.util.createBuffer();
    mode.encrypt(bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]), out, false);
    const expected = xorBuffers(partial, bufferFromBytes(ivPattern.slice(0, 5)));
    assert.strictEqual(out.bytes(), expected.bytes());
    assert.strictEqual(mode._partialBytes, 5);
  });

  it('encrypt() partial block (identity mock) – finished', function () {
    const partial = bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]);
    const out = forge.util.createBuffer();
    mode.encrypt(bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]), out, true);
    const expected = xorBuffers(partial, bufferFromBytes(ivPattern.slice(0, 5)));
    assert.strictEqual(out.bytes(), expected.bytes());
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('encrypt() continuation after previous partial (identity mock)', function () {
    // first 5‑byte call
    const first = bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]);
    const out1 = forge.util.createBuffer();
    mode.encrypt(first, out1, false);
    assert.strictEqual(out1.length(), 5);
    assert.strictEqual(mode._partialBytes, 5);

    // second 5‑byte call (still not finished)
    const second = bufferFromBytes([0x11, 0x22, 0x33, 0x44, 0x55]);
    const out2 = forge.util.createBuffer();
    mode.encrypt(second, out2, false);
    const expectedSecond = xorBuffers(second, bufferFromBytes(ivPattern.slice(5, 10)));
    assert.strictEqual(out2.bytes(), expectedSecond.bytes());
    assert.strictEqual(mode._partialBytes, 5);
  });

  it('encrypt() full block with blockSize 8 (invert mock)', function () {
    const invertCipher = new InvertMockCipher();
    const m = new cfbMode({ cipher: invertCipher, blockSize: 8 });
    const iv8 = bufferFromBytes([0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07]);
    m.start({ iv: iv8.bytes() });

    const plain = bufferFromBytes([0x10,0x11,0x12,0x13,0x14,0x15,0x16,0x17]);
    const out = forge.util.createBuffer();
    m.encrypt(plain, out, false);

    // encrypted IV = IV ^ 0xFFFFFFFF per 32‑bit word -> each byte becomes 0xEF
    const expected = bufferFromBytes(Array(8).fill(0xEF));
    assert.strictEqual(out.bytes(), expected.bytes());
  });

  it('encrypt() partial block continuation with finish true (invert mock)', function () {
    const invertCipher = new InvertMockCipher();
    const m = new cfbMode({ cipher: invertCipher });
    m.start({ iv: ivBytes.bytes() });

    // first partial (5 bytes, not finished)
    const part1 = bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]);
    const out1 = forge.util.createBuffer();
    const ret1 = m.encrypt(part1, out1, false);
    assert.strictEqual(ret1, true);
    assert.strictEqual(out1.length(), 5);
    assert.strictEqual(m._partialBytes, 5);

    // encrypted IV for the first 5 bytes
    const encryptedIv = forge.util.createBuffer();
    for (let i = 0; i < ivPattern.length; i += 4) {
      const word = (
        (ivPattern[i] << 24) |
        (ivPattern[i + 1] << 16) |
        (ivPattern[i + 2] << 8) |
        ivPattern[i + 3]
      ) ^ 0xFFFFFFFF;
      encryptedIv.putInt32(word);
    }
    const expected1 = xorBuffers(part1, encryptedIv.getBytes(5));
    assert.strictEqual(out1.bytes(), expected1.bytes());

    // second call – 11 bytes, finish = true
    const part2 = bufferFromBytes([0x01,0x02,0x03,0x04,0x05,0x06,0x07,0x08,0x09,0x0A,0x0B]);
    const out2 = forge.util.createBuffer();
    m.encrypt(part2, out2, true);

    // full plaintext (16 bytes)
    const fullPlain = forge.util.createBuffer();
    fullPlain.putBytes(part1.bytes());
    fullPlain.putBytes(part2.bytes());

    const expectedFull = xorBuffers(fullPlain, encryptedIv);
    const combined = forge.util.createBuffer();
    combined.putBytes(out1.bytes());
    combined.putBytes(out2.bytes());

    assert.strictEqual(combined.bytes(), expectedFull.bytes());
    assert.strictEqual(m._partialBytes, 0);
  });

  it('decrypt() with empty input should return true and produce no output', function () {
    const input = forge.util.createBuffer();
    const output = forge.util.createBuffer();
    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('decrypt() full block (invert mock) – recovers plaintext', function () {
    const invertCipher = new InvertMockCipher();
    const m = new cfbMode({ cipher: invertCipher });
    m.start({ iv: ivBytes.bytes() });

    const plain = bufferFromBytes([...Array(16).keys()].map(v => v + 1)); // 0x01 … 0x10
    const cipher = forge.util.createBuffer();
    m.encrypt(bufferFromBytes([...Array(16).keys()].map(v => v + 1)), cipher, true);

    const out = forge.util.createBuffer();
    m.decrypt(cipher, out, true);
    assert.strictEqual(out.bytes(), plain.bytes());
  });

  it('decrypt() partial block (identity mock) – not finished', function () {
    const partialCipher = xorBuffers(
      bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]),
      bufferFromBytes(ivPattern.slice(0, 5))
    );
    const out = forge.util.createBuffer();
    const ret = mode.decrypt(partialCipher, out, false);
    assert.strictEqual(ret, true);
    const expected = xorBuffers(partialCipher, bufferFromBytes(ivPattern.slice(0, 5)));
    assert.strictEqual(out.bytes(), expected.bytes());
    assert.strictEqual(mode._partialBytes, 5);
  });

  it('decrypt() partial block (identity mock) – finished', function () {
    const partialCipher = xorBuffers(
      bufferFromBytes([0xAA, 0xBB, 0xCC, 0xDD, 0xEE]),
      bufferFromBytes(ivPattern.slice(0, 5))
    );
    const out = forge.util.createBuffer();
    mode.decrypt(partialCipher, out, true);
    const expected = xorBuffers(partialCipher, bufferFromBytes(ivPattern.slice(0, 5)));
    assert.strictEqual(out.bytes(), expected.bytes());
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('decrypt() continuation after previous partial (identity mock)', function () {
    // first partial (5 bytes)
    const firstCipher = xorBuffers(
      bufferFromBytes([0x01, 0x02, 0x03, 0x04, 0x05]),
      bufferFromBytes(ivPattern.slice(0, 5))
    );
    const out1 = forge.util.createBuffer();
    mode.decrypt(firstCipher, out1, false);
    assert.strictEqual(out1.bytes(),
      bufferFromBytes([0x01, 0x02, 0x03, 0x04, 0x05]).bytes());
    assert.strictEqual(mode._partialBytes, 5);

    // second partial (next 5 bytes)
    const secondCipher = xorBuffers(
      bufferFromBytes([0x06, 0x07, 0x08, 0x09, 0x0A]),
      bufferFromBytes(ivPattern.slice(5, 10))
    );
    const out2 = forge.util.createBuffer();
    mode.decrypt(secondCipher, out2, false);
    const expected2 = bufferFromBytes([0x06, 0x07, 0x08, 0x09, 0x0A]);
    assert.strictEqual(out2.bytes(), expected2.bytes());
    assert.strictEqual(mode._partialBytes, 5);
  });

  it('decrypt() partial block continuation with finish true (invert mock)', function () {
    const invertCipher = new InvertMockCipher();
    const m = new cfbMode({ cipher: invertCipher });
    m.start({ iv: ivBytes.bytes() });

    // encrypted IV (same as in encrypt test)
    const encryptedIv = forge.util.createBuffer();
    for (let i = 0; i < ivPattern.length; i += 4) {
      const word = (
        (ivPattern[i] << 24) |
        (ivPattern[i + 1] << 16) |
        (ivPattern[i + 2] << 8) |
        ivPattern[i + 3]
      ) ^ 0xFFFFFFFF;
      encryptedIv.putInt32(word);
    }

    // first partial (5 bytes)
    const part1Plain = bufferFromBytes([0x01,0x02,0x03,0x04,0x05]);
    const part1Cipher = xorBuffers(part1Plain, encryptedIv.getBytes(5));
    const out1 = forge.util.createBuffer();
    const ret1 = m.decrypt(part1Cipher, out1, false);
    assert.strictEqual(ret1, true);
    assert.strictEqual(out1.bytes(), part1Plain.bytes());
    assert.strictEqual(m._partialBytes, 5);

    // second partial (11 bytes), finish = true
    const part2Plain = bufferFromBytes([0x06,0x07,0x08,0x09,0x0A,0x0B,0x0C,0x0D,0x0E,0x0F,0x10]);
    const part2Cipher = xorBuffers(part2Plain, encryptedIv.getBytes(11));
    const out2 = forge.util.createBuffer();
    m.decrypt(part2Cipher, out2, true);
    assert.strictEqual(out2.bytes(), part2Plain.bytes());
    assert.strictEqual(m._partialBytes, 0);
  });

  it('encrypt() without prior start() should throw TypeError', function () {
    const m = new cfbMode({ cipher: mockCipher });
    const input = bufferFromBytes([0x01,0x02,0x03,0x04]);
    const output = forge.util.createBuffer();
    assert.throws(() => m.encrypt(input, output, false), TypeError);
  });

  it('encrypt() with missing cipher should throw TypeError', function () {
    const m = new cfbMode({}); // no cipher supplied
    m.start({ iv: ivBytes.bytes() });
    const input = bufferFromBytes([0x01,0x02,0x03,0x04]);
    const output = forge.util.createBuffer();
    assert.throws(() => m.encrypt(input, output, false), TypeError);
  });

  it('encrypt() with null input should throw TypeError', function () {
    const output = forge.util.createBuffer();
    assert.throws(() => mode.encrypt(null, output, false), TypeError);
  });

  it('decrypt() without prior start() should throw TypeError', function () {
    const m = new cfbMode({ cipher: mockCipher });
    const input = bufferFromBytes([0x01,0x02,0x03,0x04]);
    const output = forge.util.createBuffer();
    assert.throws(() => m.decrypt(input, output, false), TypeError);
  });

  it('decrypt() with missing cipher should throw TypeError', function () {
    const m = new cfbMode({}); // no cipher
    m.start({ iv: ivBytes.bytes() });
    const input = bufferFromBytes([0x01,0x02,0x03,0x04]);
    const output = forge.util.createBuffer();
    assert.throws(() => m.decrypt(input, output, false), TypeError);
  });

  it('decrypt() with null input should throw TypeError', function () {
    const output = forge.util.createBuffer();
    assert.throws(() => mode.decrypt(null, output, false), TypeError);
  });
});
