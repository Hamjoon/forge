const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

/**
 * Simple mock block cipher used for OFB tests.
 * The encrypt method copies the input block to the output block (identity).
 */
class MockCipher {
  encrypt(inBlock, outBlock) {
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = inBlock[i];
    }
  }
  decrypt() {
    // not used in OFB mode
  }
}

/**
 * Helper to create a forge Buffer from various IV representations.
 * The OFB implementation expects a forge buffer (which has a length()
 * method). This helper normalises Uint8Array, Node Buffer and strings.
 */
function ivToForgeBuffer(iv) {
  // already a forge buffer
  if (iv && typeof iv.length === 'function' && typeof iv.getBytes === 'function') {
    return iv;
  }
  // string (binary)
  if (typeof iv === 'string') {
    return forge.util.createBuffer(iv);
  }
  // Node Buffer
  if (Buffer.isBuffer(iv)) {
    return forge.util.createBuffer(iv.toString('binary'));
  }
  // Uint8Array
  if (iv instanceof Uint8Array) {
    return forge.util.createBuffer(Buffer.from(iv).toString('binary'));
  }
  throw new TypeError('Unsupported IV type');
}

/**
 * Creates an OFB mode instance using the provided cipher, IV and optional
 * block size. The IV can be a Uint8Array, string, Buffer or forge buffer.
 */
function createOFB(cipher, iv, blockSize) {
  const opts = { cipher };
  if (blockSize) opts.blockSize = blockSize;
  const mode = new forge.cipher.modes.ofb(opts);
  const ivBuf = ivToForgeBuffer(iv);
  mode.start({ iv: ivBuf });
  return mode;
}

/**
 * Expected 32‑bit integers derived from the sequential IV
 * 0x00,0x01,…,0x0F (big‑endian interpretation – the way node‑forge stores them).
 */
const expectedInts = [
  0x00010203,
  0x04050607,
  0x08090A0B,
  0x0C0D0E0F
];

describe('cipher.modes.ofb', function () {
  let mode;
  const blockSize = 16; // default block size for OFB
  const ivBytes = Buffer.alloc(blockSize, 0x01); // IV = 0x01 repeated

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // create a fresh OFB mode instance before each test
    const mockCipher = new MockCipher();
    mode = new node_forge.cipher.modes.ofb({
      cipher: mockCipher,
      blockSize: blockSize
    });
    // start the mode with a known IV
    const ivBuffer = node_forge.util.createBuffer(ivBytes);
    mode.start({ iv: ivBuffer });
  });

  afterEach(function () {
    // clean up references
    mode = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should initialise internal state with the provided IV', function () {
    // The IV consists of 0x01 repeated; each 32‑bit integer should be 0x01010101
    const expectedInt = 0x01010101;
    for (let i = 0; i < mode._ints; ++i) {
      assert.strictEqual(mode._inBlock[i], expectedInt);
    }
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('should encrypt a full block correctly (XOR with cipher output)', function () {
    // Input: 16 bytes 0x00,0x11,0x22,…,0xFF
    const inputBytes = Buffer.from([
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77,
      0x88, 0x99, 0xaa, 0xbb,
      0xcc, 0xdd, 0xee, 0xff
    ]);
    const input = node_forge.util.createBuffer(inputBytes);
    const output = node_forge.util.createBuffer();

    mode.encrypt(input, output, true); // finish = true

    // Expected output = input XOR IV (IV bytes are 0x01)
    const expected = Buffer.alloc(blockSize);
    for (let i = 0; i < blockSize; ++i) {
      expected[i] = inputBytes[i] ^ 0x01;
    }

    assert.strictEqual(output.length(), blockSize);
    assert.strictEqual(output.getBytes(), expected.toString('binary'));
  });

  it('should handle a partial block correctly', function () {
    // First call with 5 bytes (partial block)
    const partial1 = Buffer.from([0xaa, 0xbb, 0xcc, 0xdd, 0xee]);
    const input1 = node_forge.util.createBuffer(partial1);
    const output1 = node_forge.util.createBuffer();

    mode.encrypt(input1, output1, false); // not finished yet

    // Expected: each byte XORed with 0x01 (the first 5 IV bytes)
    const expected1 = Buffer.alloc(partial1.length);
    for (let i = 0; i < partial1.length; ++i) {
      expected1[i] = partial1[i] ^ 0x01;
    }

    assert.strictEqual(output1.length(), partial1.length);
    assert.strictEqual(output1.getBytes(), expected1.toString('binary'));

    // After the partial encrypt the mode should remember that 5 bytes have been processed
    assert.strictEqual(mode._partialBytes, 5);

    // Second call with the remaining 11 bytes to complete the block
    const partial2 = Buffer.from([
      0x01, 0x02, 0x03, 0x04, 0x05,
      0x06, 0x07, 0x08, 0x09, 0x0a,
      0x0b
    ]);
    const input2 = node_forge.util.createBuffer(partial2);
    const output2 = node_forge.util.createBuffer();

    mode.encrypt(input2, output2, true); // finish = true

    // Expected output for the second call is the XOR of those 11 bytes with the
    // next 11 bytes of the cipher stream (still 0x01 because our mock cipher copies the IV)
    const expected2 = Buffer.alloc(partial2.length);
    for (let i = 0; i < partial2.length; ++i) {
      expected2[i] = partial2[i] ^ 0x01;
    }

    assert.strictEqual(output2.length(), partial2.length);
    assert.strictEqual(output2.getBytes(), expected2.toString('binary'));

    // After completing the block the partial byte counter must be cleared
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.start – throws when iv is missing', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: {} });
    assert.throws(() => mode.start({}), /Invalid IV parameter/);
  });

  it('ofb.start – throws when iv is too short', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: {} });
    // use a forge buffer so that length() works
    const shortIv = forge.util.createBuffer(Buffer.alloc(8).toString('binary'));
    assert.throws(
      () => mode.start({ iv: shortIv }),
      /Invalid IV length; got 8 bytes and expected 16 bytes/
    );
  });

  it('ofb.start – Uint8Array IV (exact blockSize)', function () {
    const iv = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    const mode = createOFB({ encrypt: () => {} }, iv);
    assert.deepStrictEqual(mode._inBlock, expectedInts);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.start – string IV', function () {
    const ivStr = '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F';
    const mode = createOFB({ encrypt: () => {} }, ivStr);
    assert.deepStrictEqual(mode._inBlock, expectedInts);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.start – forge buffer IV', function () {
    const ivBuf = forge.util.createBuffer()
      .putBytes('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F');
    const mode = createOFB({ encrypt: () => {} }, ivBuf);
    assert.deepStrictEqual(mode._inBlock, expectedInts);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.start – Uint8Array longer than blockSize (extra bytes ignored)', function () {
    const iv = new Uint8Array([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      16, 17, 18, 19
    ]);
    const mode = createOFB({ encrypt: () => {} }, iv);
    assert.deepStrictEqual(mode._inBlock, expectedInts);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.encrypt – returns true when input buffer is empty', function () {
    const mode = createOFB({ encrypt: () => {} }, new Uint8Array(16));
    const input = forge.util.createBuffer(); // length 0
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('ofb.encrypt – full block XOR with keystream (no pending partial)', function () {
    const keystream = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    const cipher = {
      encrypt: (inBlock, outBlock) => {
        for (let i = 0; i < keystream.length; ++i) outBlock[i] = keystream[i];
      }
    };
    const mode = createOFB(cipher, new Uint8Array(16));

    const input = forge.util.createBuffer()
      .putInt32(0xAAAAAAAA).putInt32(0xBBBBBBBB)
      .putInt32(0xCCCCCCCC).putInt32(0xDDDDDDDD);
    const output = forge.util.createBuffer();

    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, undefined);
    // Expected ciphertext = input XOR keystream (big‑endian)
    const expected = Buffer.alloc(16);
    const ints = [
      0xAAAAAAAA ^ 0x11111111,
      0xBBBBBBBB ^ 0x22222222,
      0xCCCCCCCC ^ 0x33333333,
      0xDDDDDDDD ^ 0x44444444
    ];
    for (let i = 0; i < ints.length; ++i) {
      expected.writeInt32BE(ints[i], i * 4);
    }
    assert.strictEqual(output.length(), 16);
    assert.strictEqual(output.getBytes(), expected.toString('binary'));

    // internal _inBlock should now be the keystream for the next round
    assert.deepStrictEqual(mode._inBlock, keystream);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.encrypt – partial block, finish false', function () {
    const keystream = [0x01020304, 0x05060708, 0x090A0B0C, 0x0D0E0F10];
    const cipher = {
      encrypt: (inBlock, outBlock) => {
        for (let i = 0; i < keystream.length; ++i) outBlock[i] = keystream[i];
      }
    };
    const mode = createOFB(cipher, new Uint8Array(16));

    const input = forge.util.createBuffer().putBytes('\x00\x01\x02\x03\x04'); // 5 bytes
    const output = forge.util.createBuffer();

    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    // Build expected bytes from the keystream (big‑endian)
    const ksBuf = Buffer.alloc(16);
    for (let i = 0; i < keystream.length; ++i) {
      ksBuf.writeInt32BE(keystream[i], i * 4);
    }
    const expected = Buffer.alloc(5);
    for (let i = 0; i < 5; ++i) {
      expected[i] = input.getBytes()[i] ^ ksBuf[i];
    }
    assert.strictEqual(output.length(), 5);
    assert.strictEqual(output.getBytes(), expected.toString('binary'));
    assert.strictEqual(mode._partialBytes, 5); // 5 bytes processed
    // _inBlock stays the original IV (still zeros because keystream not stored yet)
    assert.deepStrictEqual(mode._inBlock, [0, 0, 0, 0]);
  });

  it('ofb.encrypt – partial block, finish true (clears partial state)', function () {
    const keystream = [0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF];
    const cipher = {
      encrypt: (inBlock, outBlock) => {
        for (let i = 0; i < keystream.length; ++i) outBlock[i] = keystream[i];
      }
    };
    const mode = createOFB(cipher, new Uint8Array(16));

    const input = forge.util.createBuffer().putBytes('\xAA\xBB\xCC\xDD\xEE'); // 5 bytes
    const output = forge.util.createBuffer();

    const ret = mode.encrypt(input, output, true);
    assert.strictEqual(ret, undefined);
    const expected = Buffer.from([0xAA ^ 0xFF,
                                 0xBB ^ 0xFF,
                                 0xCC ^ 0xFF,
                                 0xDD ^ 0xFF,
                                 0xEE ^ 0xFF]);
    assert.strictEqual(output.length(), 5);
    assert.strictEqual(output.getBytes(), expected.toString('binary'));
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('ofb.encrypt – continuation after a partial block (two calls)', function () {
    const keystream = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    const cipher = {
      encrypt: (inBlock, outBlock) => {
        for (let i = 0; i < keystream.length; ++i) outBlock[i] = keystream[i];
      }
    };
    const mode = createOFB(cipher, new Uint8Array(16));

    // First (partial) call – 5 bytes
    const input1 = forge.util.createBuffer().putBytes('\x01\x02\x03\x04\x05');
    const output1 = forge.util.createBuffer();
    const ret1 = mode.encrypt(input1, output1, false);
    assert.strictEqual(ret1, true);
    const ksBuf = Buffer.alloc(16);
    for (let i = 0; i < keystream.length; ++i) {
      ksBuf.writeInt32BE(keystream[i], i * 4);
    }
    const expected1 = Buffer.alloc(5);
    for (let i = 0; i < 5; ++i) {
      expected1[i] = input1.getBytes()[i] ^ ksBuf[i];
    }
    assert.strictEqual(output1.getBytes(), expected1.toString('binary'));
    assert.strictEqual(mode._partialBytes, 5);

    // Second call – remaining 11 bytes + extra 2 bytes (total 13)
    const input2 = forge.util.createBuffer()
      .putBytes('\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10\x11\x12');
    const output2 = forge.util.createBuffer();
    const ret2 = mode.encrypt(input2, output2, false);
    assert.strictEqual(ret2, undefined);

    // Build expected output for the second call
    const expected2 = Buffer.alloc(13);
    // first 11 bytes complete the pending block
    for (let i = 0; i < 11; ++i) {
      expected2[i] = input2.getBytes()[i] ^ ksBuf[5 + i];
    }
    // after the block is completed, the cipher produces a new keystream block
    // (same as original keystream because our mock encrypt copies input to output)
    // XOR the remaining 2 bytes with the first two bytes of the new keystream
    for (let i = 0; i < 2; ++i) {
      expected2[11 + i] = input2.getBytes()[11 + i] ^ ksBuf[i];
    }

    assert.strictEqual(output2.length(), 13);
    assert.strictEqual(output2.getBytes(), expected2.toString('binary'));

    // After second call the partial counter must be cleared and _inBlock updated
    assert.strictEqual(mode._partialBytes, 0);
    assert.deepStrictEqual(mode._inBlock, keystream);
  });

  it('ofb.decrypt – behaves identically to encrypt', function () {
    const keystream = [0x0F0E0D0C, 0x0B0A0908, 0x07060504, 0x03020100];
    const cipher = {
      encrypt: (inBlock, outBlock) => {
        for (let i = 0; i < keystream.length; ++i) outBlock[i] = keystream[i];
      }
    };
    const mode = createOFB(cipher, new Uint8Array(16));

    const ciphertext = forge.util.createBuffer()
      .putInt32(0xA5A5A5A5).putInt32(0x5A5A5A5A)
      .putInt32(0xFFFFFFFF).putInt32(0x00000000);
    const output = forge.util.createBuffer();

    const ret = mode.decrypt(ciphertext, output, false);
    assert.strictEqual(ret, undefined);

    // plaintext = ciphertext XOR keystream (big‑endian)
    const plainInts = [
      0xA5A5A5A5 ^ 0x0F0E0D0C,
      0x5A5A5A5A ^ 0x0B0A0908,
      0xFFFFFFFF ^ 0x07060504,
      0x00000000 ^ 0x03020100
    ];
    const expected = Buffer.alloc(16);
    for (let i = 0; i < plainInts.length; ++i) {
      expected.writeInt32BE(plainInts[i], i * 4);
    }
    assert.strictEqual(output.getBytes(), expected.toString('binary'));
    // internal state should now hold the keystream block
    assert.deepStrictEqual(mode._inBlock, keystream);
  });

  it('ofb.encrypt – custom blockSize handling (8‑byte blocks)', function () {
    const keystream = [0x11223344, 0x55667788]; // two 32‑bit ints = 8 bytes
    const cipher = {
      encrypt: (inBlock, outBlock) => {
        outBlock[0] = keystream[0];
        outBlock[1] = keystream[1];
      }
    };
    const mode = createOFB(cipher, new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]), 8);

    const input = forge.util.createBuffer()
      .putBytes('\x10\x20\x30\x40\x50\x60\x70\x80');
    const output = forge.util.createBuffer();

    mode.encrypt(input, output, false);
    // Build expected bytes (big‑endian keystream)
    const ksBuf = Buffer.alloc(8);
    ksBuf.writeInt32BE(keystream[0], 0);
    ksBuf.writeInt32BE(keystream[1], 4);
    const expected = Buffer.alloc(8);
    for (let i = 0; i < 8; ++i) {
      expected[i] = input.getBytes()[i] ^ ksBuf[i];
    }
    assert.strictEqual(output.length(), 8);
    assert.strictEqual(output.getBytes(), expected.toString('binary'));
    // _inBlock should now be the keystream block
    assert.deepStrictEqual(mode._inBlock, keystream);
  });

  it('ofb.encrypt – does not throw if called before start (empty input)', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: { encrypt: () => {} } });
    const input = forge.util.createBuffer(); // empty
    const output = forge.util.createBuffer();
    // Should simply return true without throwing
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('ofb.encrypt – does not throw when input is not a forge buffer (treated as empty)', function () {
    const mode = createOFB({ encrypt: () => {} }, new Uint8Array(16));
    // Pass a non‑forge object; encrypt should return true (no data to process)
    const ret = mode.encrypt({ length: () => 0 }, forge.util.createBuffer(), false);
    assert.strictEqual(ret, true);
  });

  it('ofb.start – TypeError when IV is a plain short array', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: {} });
    assert.throws(() => mode.start({ iv: [0, 1, 2, 3] }), TypeError);
  });

  it('ofb.start – TypeError when IV is null', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: {} });
    assert.throws(() => mode.start({ iv: null }), TypeError);
  });

  it('ofb.start – RangeError when blockSize is not a multiple of 4', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: {} });
    const iv = forge.util.createBuffer(Buffer.alloc(16).toString('binary'));
    assert.throws(() => mode.start({ iv, blockSize: 10 }), RangeError);
  });

  it('ofb.start – error when IV string shorter than blockSize', function () {
    const mode = new forge.cipher.modes.ofb({ cipher: {} });
    assert.throws(
      () => mode.start({ iv: 'short' }),
      /Invalid IV length; got 5 bytes and expected 16 bytes/
    );
  });
});
