const assert = require('assert');
const forge = require('node-forge');

describe('cipher.modes.cbc.prototype.encrypt', function () {
  // a very small mock cipher that just copies the input block to the output block
  const mockCipher = {
    encrypt(inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt() {
      // not used in these tests
    }
  };

  // helper to create a 16‑byte buffer from an array of 32‑bit integers
  function bufferFromInts(ints) {
    const buf = forge.util.createBuffer();
    ints.forEach(i => buf.putInt32(i));
    return buf;
  }

  let cbc;      // the CBC mode instance under test
  let ivBuf;    // IV buffer (16 bytes)

  before(function () {
    // initialise a deterministic IV: [1,2,3,4]
    ivBuf = bufferFromInts([1, 2, 3, 4]);
  });

  beforeEach(function () {
    // create a fresh CBC instance for each test
    cbc = new forge.cipher.modes.cbc({
      cipher: mockCipher,
      blockSize: 16
    });
    // start the mode with the IV – this also sets cbc._prev
    cbc.start({ iv: ivBuf });
  });

  afterEach(function () {
    // nothing to clean up for this simple mock, but the hook is kept for symmetry
  });

  after(function () {
    // no global teardown required
  });

  it('should encrypt a full block correctly (XOR with IV then mock encrypt)', function () {
    // plaintext block: [5,6,7,8]
    const plain = bufferFromInts([5, 6, 7, 8]);
    const out = forge.util.createBuffer();

    // perform encryption; finish = true because this is the last block
    cbc.encrypt(plain, out, true);

    // expected XOR of IV and plaintext: [1^5, 2^6, 3^7, 4^8] = [4,4,4,12]
    const expectedInts = [4, 4, 4, 12];
    const expectedBuf = bufferFromInts(expectedInts);

    // compare raw bytes
    assert.strictEqual(out.bytes(), expectedBuf.bytes(),
      'output buffer does not match expected XORed ciphertext');

    // after encryption the internal previous block should be the ciphertext we just wrote
    assert.deepStrictEqual(cbc._prev, expectedInts,
      'cbc._prev was not updated to the new ciphertext block');
  });

  it('should return true when not enough data for a block and finish is false', function () {
    // only 8 bytes (half a block)
    const shortInput = forge.util.createBuffer();
    shortInput.putBytes('\x00\x01\x02\x03\x04\x05\x06\x07');

    const out = forge.util.createBuffer();

    const result = cbc.encrypt(shortInput, out, false);
    assert.strictEqual(result, true, 'encrypt should return true for insufficient data');
    // output must remain empty
    assert.strictEqual(out.length(), 0, 'output buffer should stay empty');
  });

    it('returns true when input is smaller than a block and finish is false', function () {
        const shortInput = forge.util.createBuffer();
        shortInput.putBytes('\x01\x02\x03\x04\x05\x06\x07\x08'); // 8 bytes
        const out = forge.util.createBuffer();
    
        const result = cbc.encrypt(shortInput, out, false);
        assert.strictEqual(result, true, 'expected true for insufficient data');
        assert.strictEqual(out.length(), 0, 'output buffer must stay empty');
      });

    it('processes a full‑block when finish is true even if guard would reject', function () {
        const input = forge.util.createBuffer();
        // 16 zero bytes – block size exactly
        input.putBytes('\x00'.repeat(16));
        const out = forge.util.createBuffer();
    
        // finish = true forces processing
        const result = cbc.encrypt(input, out, true);
        assert.strictEqual(result, undefined, 'no explicit return value expected');
    
        // With zero IV, XOR does nothing, then mock cipher XORs with 0xA5A5A5A5
        const expected = bufferFromInts([XOR_KEY, XOR_KEY, XOR_KEY, XOR_KEY]);
        assert.strictEqual(out.bytes(), expected.bytes(),
          'ciphertext should be 0xA5 repeated 16 bytes');
        // internal _prev must now hold the ciphertext
        assert.deepStrictEqual(cbc._prev, [XOR_KEY, XOR_KEY, XOR_KEY, XOR_KEY],
          '_prev should be updated to the new ciphertext block');
      });

    it('encrypts a full block with a zero IV, producing 0xA5… ciphertext', function () {
        // start a fresh CBC with an all‑zero IV
        const zeroIv = bufferFromInts([0, 0, 0, 0]);
        const mode = new forge.cipher.modes.cbc({
          cipher: mockCipher,
          blockSize: 16
        });
        mode.start({ iv: zeroIv });
    
        const plaintext = bufferFromInts([0x11111111, 0x22222222, 0x33333333, 0x44444444]);
        const out = forge.util.createBuffer();
    
        mode.encrypt(plaintext, out, false);
    
        // XOR with zero IV = unchanged, then XOR with 0xA5A5A5A5
        const expected = bufferFromInts([
          0x11111111 ^ XOR_KEY,
          0x22222222 ^ XOR_KEY,
          0x33333333 ^ XOR_KEY,
          0x44444444 ^ XOR_KEY
        ]);
        assert.strictEqual(out.bytes(), expected.bytes(),
          'output must match XOR‑with‑0xA5A5A5A5 result');
        assert.deepStrictEqual(mode._prev, [
          0x11111111 ^ XOR_KEY,
          0x22222222 ^ XOR_KEY,
          0x33333333 ^ XOR_KEY,
          0x44444444 ^ XOR_KEY
        ], '_prev should be updated to the ciphertext block');
      });

    it('encrypts a full block with a non‑zero IV (XOR then mock encrypt)', function () {
        const iv = bufferFromInts([0x01020304, 0x05060708, 0x090A0B0C, 0x0D0E0F10]);
        const mode = new forge.cipher.modes.cbc({
          cipher: mockCipher,
          blockSize: 16
        });
        mode.start({ iv });
    
        const plaintext = bufferFromInts([0xFFFFFFFF, 0x00000000, 0x12345678, 0x9ABCDEF0]);
        const out = forge.util.createBuffer();
    
        mode.encrypt(plaintext, out, false);
    
        // XOR with IV first
        const xorWithIv = [
          0xFFFFFFFF ^ 0x01020304,
          0x00000000 ^ 0x05060708,
          0x12345678 ^ 0x090A0B0C,
          0x9ABCDEF0 ^ 0x0D0E0F10
        ];
        // then mock‑cipher XOR with 0xA5A5A5A5
        const expectedInts = xorWithIv.map(v => v ^ XOR_KEY);
        const expected = bufferFromInts(expectedInts);
    
        assert.strictEqual(out.bytes(), expected.bytes(),
          'ciphertext must equal (plaintext XOR IV) XOR 0xA5A5A5A5');
        assert.deepStrictEqual(mode._prev, expectedInts,
          '_prev must be set to the newly produced ciphertext block');
      });

    it('updates _prev after each block, allowing chaining of multiple blocks', function () {
        // Block 1: all zeros
        const block1 = forge.util.createBuffer('\x00'.repeat(16));
        const out1 = forge.util.createBuffer();
        cbc.encrypt(block1, out1, false);
    
        const expected1 = bufferFromInts([XOR_KEY, XOR_KEY, XOR_KEY, XOR_KEY]);
        assert.strictEqual(out1.bytes(), expected1.bytes(),
          'first ciphertext should be 0xA5…');
        assert.deepStrictEqual(cbc._prev, [XOR_KEY, XOR_KEY, XOR_KEY, XOR_KEY],
          '_prev after first block');
    
        // Block 2: all 0x01
        const block2 = forge.util.createBuffer('\x01'.repeat(16));
        const out2 = forge.util.createBuffer();
        cbc.encrypt(block2, out2, false);
    
        // XOR block2 with previous ciphertext, then XOR with 0xA5A5A5A5
        const xor2 = [
          0x01010101 ^ XOR_KEY,
          0x01010101 ^ XOR_KEY,
          0x01010101 ^ XOR_KEY,
          0x01010101 ^ XOR_KEY
        ];
        const expected2 = bufferFromInts(xor2.map(v => v ^ XOR_KEY));
        assert.strictEqual(out2.bytes(), expected2.bytes(),
          'second ciphertext must match chained CBC computation');
        assert.deepStrictEqual(cbc._prev, xor2,
          '_prev should now equal the raw XOR (before mock‑cipher) of block2 and C1');
      });

    it('throws when start() is called without an iv property', function () {
        const mode = new forge.cipher.modes.cbc({ cipher: mockCipher });
        assert.throws(() => mode.start({}), /Invalid IV parameter/);
      });

    it('reuses previous block when start({iv: null}) is called after a valid start', function () {
        const mode = new forge.cipher.modes.cbc({ cipher: mockCipher });
        // first start with a real IV
        mode.start({ iv: ivBuf });
        const savedPrev = mode._prev.slice();
    
        // second start with iv:null – should copy savedPrev into _iv
        mode.start({ iv: null });
        assert.deepStrictEqual(mode._iv, savedPrev,
          '_iv must be restored from the previously stored _prev');
        assert.deepStrictEqual(mode._prev, savedPrev,
          '_prev must remain unchanged');
      });

    it('throws when start({iv: null}) is called before any IV has been set', function () {
        const mode = new forge.cipher.modes.cbc({ cipher: mockCipher });
        assert.throws(() => mode.start({ iv: null }), /Invalid IV parameter/);
      });

    it('throws TypeError if encrypt() is called before start()', function () {
        const mode = new forge.cipher.modes.cbc({ cipher: mockCipher });
        const input = forge.util.createBuffer('\x00'.repeat(16));
        const out = forge.util.createBuffer();
        assert.throws(() => mode.encrypt(input, out, false), /cannot read property '0' of undefined/);
      });

    it('throws TypeError when the supplied cipher does not implement encrypt()', function () {
        const badCipher = { decrypt: function () {} }; // missing encrypt
        const mode = new forge.cipher.modes.cbc({ cipher: badCipher });
        mode.start({ iv: ivBuf });
        const input = forge.util.createBuffer('\xFF'.repeat(16));
        const out = forge.util.createBuffer();
        assert.throws(() => mode.encrypt(input, out, false), /this\.cipher\.encrypt is not a function/);
      });

    it('throws TypeError when output buffer is null', function () {
        const input = forge.util.createBuffer('\x01'.repeat(16));
        assert.throws(() => cbc.encrypt(input, null, false), /cannot read property 'putInt32' of null/);
      });

    it('returns true and leaves output untouched when input buffer is empty', function () {
        const empty = forge.util.createBuffer('');
        const out = forge.util.createBuffer();
        const result = cbc.encrypt(empty, out, false);
        assert.strictEqual(result, true);
        assert.strictEqual(out.length(), 0);
      });

    it('returns undefined (no explicit return) when a full block is encrypted', function () {
        const input = forge.util.createBuffer('\x00'.repeat(16));
        const out = forge.util.createBuffer();
        const result = cbc.encrypt(input, out, false);
        assert.strictEqual(result, undefined);
      });

    it('handles a non‑default blockSize of 8 bytes (2 ints) correctly', function () {
        const mode = new forge.cipher.modes.cbc({
          cipher: mockCipher,
          blockSize: 8 // two 32‑bit ints per block
        });
        // zero IV (8 bytes)
        const zeroIv = bufferFromInts([0, 0]);
        mode.start({ iv: zeroIv });
    
        const plaintext = bufferFromInts([0x11223344, 0xAABBCCDD]); // 8 bytes
        const out = forge.util.createBuffer();
    
        mode.encrypt(plaintext, out, false);
    
        // XOR with zero IV = unchanged, then XOR with 0xA5A5A5A5
        const expected = bufferFromInts([
          0x11223344 ^ XOR_KEY,
          0xAABBCCDD ^ XOR_KEY
        ]);
        assert.strictEqual(out.bytes(), expected.bytes(),
          'output must be the XOR‑with‑0xA5A5A5A5 of the two 32‑bit words');
        assert.deepStrictEqual(mode._prev, [
          0x11223344 ^ XOR_KEY,
          0xAABBCCDD ^ XOR_KEY
        ], '_prev should contain the ciphertext block');
      });
});
