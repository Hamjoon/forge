/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

// ---------------------------------------------------------------------------
// Helper: a trivial “cipher” that just copies the input block to the output
// block (identity operation).  It satisfies the minimal API used by the
// mode implementations (encrypt/decrypt that accept an input array and fill
// an output array).
// ---------------------------------------------------------------------------
function identityCipher() {
  return {
    encrypt: (inBlock, outBlock) => {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: (inBlock, outBlock) => {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };
}

// ---------------------------------------------------------------------------
// Tests for the exported utility functions
// ---------------------------------------------------------------------------
describe('cipherModes utilities', () => {
  describe('transformIV', () => {
    it('accepts a string of correct length', () => {
      const ivStr = '1234567890abcdef'; // 16 chars = 16 bytes
      const transformed = cipherModes.transformIV(ivStr, 16);
      // Should be an array of 4 32‑bit integers
      assert(Array.isArray(transformed));
      assert.strictEqual(transformed.length, 4);
    });

    it('accepts a Uint8Array (or plain array) longer than 4 bytes', () => {
      const ivArray = new Uint8Array([
        0x00, 0x01, 0x02, 0x03,
        0x04, 0x05, 0x06, 0x07,
        0x08, 0x09, 0x0a, 0x0b,
        0x0c, 0x0d, 0x0e, 0x0f
      ]);
      const transformed = cipherModes.transformIV(ivArray, 16);
      assert(Array.isArray(transformed));
      assert.strictEqual(transformed.length, 4);
    });

    it('throws when IV is shorter than blockSize', () => {
      const shortIv = forge.util.createBuffer('short');
      assert.throws(() => {
        cipherModes.transformIV(shortIv, 16);
      }, /Invalid IV length/);
    });
  });

  describe('inc32', () => {
    it('increments the low‑order word without overflow', () => {
      const block = [0x00000000, 0x00000000, 0x00000000, 0x00000001];
      cipherModes.inc32(block);
      assert.deepStrictEqual(block, [0x00000000, 0x00000000, 0x00000000, 0x00000002]);
    });

    it('wraps around on overflow of the low‑order word', () => {
      const block = [0x11111111, 0x22222222, 0x33333333, 0xffffffff];
      cipherModes.inc32(block);
      assert.deepStrictEqual(block, [0x11111111, 0x22222222, 0x33333333, 0x00000000]);
    });
  });

  describe('from64To32', () => {
    it('splits a 64‑bit number into two 32‑bit big‑endian parts', () => {
      const num = 0x123456789ABCDEF0n; // use BigInt for clarity
      const result = cipherModes.from64To32(Number(num));
      // Expected high = 0x12345678, low = 0x9ABCDEF0
      assert.deepStrictEqual(result, [0x12345678, 0x9ABCDEF0]);
    });

    it('handles numbers that fit in 32 bits (high part = 0)', () => {
      const num = 0x00000000FFFFFFFF;
      const result = cipherModes.from64To32(num);
      assert.deepStrictEqual(result, [0x00000000, 0xFFFFFFFF]);
    });
  });
});

// ---------------------------------------------------------------------------
// Tests for the cipher mode implementations (using the identity cipher)
// ---------------------------------------------------------------------------
describe('cipherModes implementations (identity cipher)', () => {
  const blockSize = 16;
  const keyCipher = identityCipher();

  // Helper to create a buffer from a string and pad it to blockSize if needed
  function bufferFromString(str) {
    return forge.util.createBuffer(str, 'raw');
  }

  // -------------------------------------------------------------------------
  // ECB mode
  // -------------------------------------------------------------------------
  describe('ECB mode', () => {
    const ecb = new cipherModes.ecb({ cipher: keyCipher, blockSize });

    it('encrypts a full block unchanged', () => {
      const input = bufferFromString('ABCDEFGHIJKLMNOP'); // 16 bytes
      const output = forge.util.createBuffer();
      ecb.encrypt(input, output, true);
      assert.strictEqual(output.bytes(), 'ABCDEFGHIJKLMNOP');
    });

    it('decrypts a full block unchanged', () => {
      const input = bufferFromString('1234567890ABCDEF');
      const output = forge.util.createBuffer();
      ecb.decrypt(input, output, true);
      assert.strictEqual(output.bytes(), '1234567890ABCDEF');
    });

    it('pads according to PKCS#7', () => {
      const input = bufferFromString('SHORT'); // 5 bytes
      const padded = forge.util.createBuffer();
      // pad mutates the buffer in‑place, so we copy first
      const copy = forge.util.createBuffer(input.bytes());
      ecb.pad(copy, {});
      // The padding byte should be (blockSize - 5) = 11 = 0x0b
      const expectedByte = String.fromCharCode(0x0b);
      const expected = 'SHORT' + expectedByte.repeat(11);
      assert.strictEqual(copy.bytes(), expected);
    });

    it('unpads correctly', () => {
      const padded = bufferFromString('DATA' + String.fromCharCode(0x0c).repeat(12));
      const result = ecb.unpad(padded, { overflow: 0 });
      assert.strictEqual(result, true);
      assert.strictEqual(padded.bytes(), 'DATA');
    });

    it('fails unpad when overflow flag is set', () => {
      const padded = bufferFromString('DATA' + String.fromCharCode(0x04).repeat(4));
      const result = ecb.unpad(padded, { overflow: 1 });
      assert.strictEqual(result, false);
    });
  });

  // -------------------------------------------------------------------------
  // CBC mode
  // -------------------------------------------------------------------------
  describe('CBC mode', () => {
    const iv = forge.util.createBuffer('A'.repeat(16), 'raw');
    const cbc = new cipherModes.cbc({ cipher: keyCipher, blockSize });

    it('encrypts and decrypts a single block round‑trip', () => {
      cbc.start({ iv: iv });
      const plaintext = bufferFromString('HELLO WORLD!!!!'); // 16 bytes
      const ciphertext = forge.util.createBuffer();
      cbc.encrypt(plaintext, ciphertext, true);

      // reset for decryption
      const cbcDec = new cipherModes.cbc({ cipher: keyCipher, blockSize });
      cbcDec.start({ iv: iv });
      const decrypted = forge.util.createBuffer();
      // Need a fresh buffer for input because ciphertext buffer was consumed
      const cipherInput = forge.util.createBuffer(ciphertext.bytes(), 'raw');
      cbcDec.decrypt(cipherInput, decrypted, true);
      assert.strictEqual(decrypted.bytes(), 'HELLO WORLD!!!!');
    });

    it('throws on missing IV', () => {
      const badCbc = new cipherModes.cbc({ cipher: keyCipher, blockSize });
      assert.throws(() => badCbc.start({}), /Invalid IV parameter/);
    });

    it('uses previous block when IV is null (legacy support)', () => {
      const cbc1 = new cipherModes.cbc({ cipher: keyCipher, blockSize });
      cbc1.start({ iv });
      const pt1 = bufferFromString('1234567890ABCDEF');
      const ct1 = forge.util.createBuffer();
      cbc1.encrypt(pt1, ct1, true);

      // start a new instance with iv: null – should reuse last block
      const cbc2 = new cipherModes.cbc({ cipher: keyCipher, blockSize });
      // Manually set previous block from previous instance
      cbc2._prev = cbc1._prev.slice(0);
      cbc2.start({ iv: null });
      const pt2 = bufferFromString('FEDCBA0987654321');
      const ct2 = forge.util.createBuffer();
      cbc2.encrypt(pt2, ct2, true);
      // Decrypt both blocks with a fresh instance to ensure they round‑trip
      const dec = new cipherModes.cbc({ cipher: keyCipher, blockSize });
      dec.start({ iv });
      const allCipher = forge.util.createBuffer(ct1.bytes() + ct2.bytes(), 'raw');
      const out = forge.util.createBuffer();
      dec.decrypt(allCipher, out, true);
      assert.strictEqual(out.bytes(), '1234567890ABCDEF' + 'FEDCBA0987654321');
    });
  });

  // -------------------------------------------------------------------------
  // CFB mode
  // -------------------------------------------------------------------------
  describe('CFB mode', () => {
    const iv = forge.util.createBuffer('B'.repeat(16), 'raw');
    const cfb = new cipherModes.cfb({ cipher: keyCipher, blockSize });

    it('encrypts and decrypts data of arbitrary length', () => {
      cfb.start({ iv });
      const plaintext = bufferFromString('THIS IS A TEST OF CFB MODE'); // 27 bytes
      const ciphertext = forge.util.createBuffer();
      // encrypt in two steps to test partial‑block handling
      const part1 = forge.util.createBuffer(plaintext.bytes().slice(0, 10), 'raw');
      const part2 = forge.util.createBuffer(plaintext.bytes().slice(10), 'raw');
      cfb.encrypt(part1, ciphertext, false);
      cfb.encrypt(part2, ciphertext, true);

      // Decrypt
      const cfbDec = new cipherModes.cfb({ cipher: keyCipher, blockSize });
      cfbDec.start({ iv });
      const decrypted = forge.util.createBuffer();
      const cipherIn = forge.util.createBuffer(ciphertext.bytes(), 'raw');
      cfbDec.decrypt(cipherIn, decrypted, true);
      assert.strictEqual(decrypted.bytes(), 'THIS IS A TEST OF CFB MODE');
    });
  });

  // -------------------------------------------------------------------------
  // OFB mode
  // -------------------------------------------------------------------------
  describe('OFB mode', () => {
    const iv = forge.util.createBuffer('C'.repeat(16), 'raw');
    const ofb = new cipherModes.ofb({ cipher: keyCipher, blockSize });

    it('encrypts and decrypts round‑trip', () => {
      ofb.start({ iv });
      const plaintext = bufferFromString('OFB MODE TESTING DATA');
      const ciphertext = forge.util.createBuffer();
      ofb.encrypt(plaintext, ciphertext, true);

      const ofbDec = new cipherModes.ofb({ cipher: keyCipher, blockSize });
      ofbDec.start({ iv });
      const decrypted = forge.util.createBuffer();
      const input = forge.util.createBuffer(ciphertext.bytes(), 'raw');
      ofbDec.decrypt(input, decrypted, true);
      assert.strictEqual(decrypted.bytes(), 'OFB MODE TESTING DATA');
    });
  });

  // -------------------------------------------------------------------------
  // CTR mode
  // -------------------------------------------------------------------------
  describe('CTR mode', () => {
    const iv = forge.util.createBuffer('D'.repeat(16), 'raw');
    const ctr = new cipherModes.ctr({ cipher: keyCipher, blockSize });

    it('encrypts and decrypts correctly (identical operation)', () => {
      ctr.start({ iv });
      const plaintext = bufferFromString('CTR TEST MESSAGE 12345');
      const ciphertext = forge.util.createBuffer();
      ctr.encrypt(plaintext, ciphertext, true);

      const ctrDec = new cipherModes.ctr({ cipher: keyCipher, blockSize });
      ctrDec.start({ iv });
      const decrypted = forge.util.createBuffer();
      const input = forge.util.createBuffer(ciphertext.bytes(), 'raw');
      ctrDec.decrypt(input, decrypted, true);
      assert.strictEqual(decrypted.bytes(), 'CTR TEST MESSAGE 12345');
    });
  });

  // -------------------------------------------------------------------------
  // GCM mode – focus on tag generation / verification using the identity cipher
  // -------------------------------------------------------------------------
  describe('GCM mode', () => {
    const iv = forge.util.createBuffer('E'.repeat(12), 'raw'); // 96‑bit IV
    const gcm = new cipherModes.gcm({ cipher: keyCipher, blockSize });

    it('generates a tag and verifies it on decryption', () => {
      // ---------- Encryption ----------
      gcm.start({
        iv: iv,
        additionalData: '',
        tagLength: 128,
        decrypt: false
      });
      const plaintext = bufferFromString('GCM MODE TEST');
      const ciphertext = forge.util.createBuffer();
      gcm.encrypt(plaintext, ciphertext, true);
      const ok = gcm.afterFinish(ciphertext, { decrypt: false });
      assert.strictEqual(ok, true);
      const tag = gcm.tag.getBytes(); // capture tag for later verification

      // ---------- Decryption ----------
      const gcmDec = new cipherModes.gcm({ cipher: keyCipher, blockSize });
      gcmDec.start({
        iv: iv,
        additionalData: '',
        tagLength: 128,
        decrypt: true,
        tag: tag
      });
      const decrypted = forge.util.createBuffer();
      const encInput = forge.util.createBuffer(ciphertext.bytes(), 'raw');
      gcmDec.decrypt(encInput, decrypted, true);
      const okDec = gcmDec.afterFinish(decrypted, { decrypt: true, overflow: 0 });
      assert.strictEqual(okDec, true);
      assert.strictEqual(decrypted.bytes(), 'GCM MODE TEST');
    });

    it('fails verification when tag is altered', () => {
      // encrypt to obtain a valid tag
      const gcmEnc = new cipherModes.gcm({ cipher: keyCipher, blockSize });
      gcmEnc.start({
        iv,
        additionalData: '',
        tagLength: 128,
        decrypt: false
      });
      const pt = bufferFromString('FAIL TAG TEST');
      const ct = forge.util.createBuffer();
      gcmEnc.encrypt(pt, ct, true);
      gcmEnc.afterFinish(ct, { decrypt: false });
      const goodTag = gcmEnc.tag.getBytes();

      // corrupt the tag (flip first byte)
      const badTag = String.fromCharCode(goodTag.charCodeAt(0) ^ 0xff) + goodTag.slice(1);

      const gcmDec = new cipherModes.gcm({ cipher: keyCipher, blockSize });
      gcmDec.start({
        iv,
        additionalData: '',
        tagLength: 128,
        decrypt: true,
        tag: badTag
      });
      const decOut = forge.util.createBuffer();
      const ctIn = forge.util.createBuffer(ct.bytes(), 'raw');
      gcmDec.decrypt(ctIn, decOut, true);
      const ok = gcmDec.afterFinish(decOut, { decrypt: true, overflow: 0 });
      assert.strictEqual(ok, false);
    });
  });
});
