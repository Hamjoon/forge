const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

describe('cipherModes utility functions', function () {
  /** --------------------------------------------------------------------
   * transformIV
   * -------------------------------------------------------------------- */
  describe('transformIV', function () {
    const blockSize = 16; // default block size used by the implementation

    it('converts a string IV to an array of 32‑bit integers', function () {
      const ivString = '1234567890abcdef'; // 16‑byte ASCII string
      const result = cipherModes.transformIV(ivString, blockSize);
      // expected result: read the string as a buffer and pull four Int32 values
      const buf = forge.util.createBuffer(ivString);
      const expected = [
        buf.getInt32(),
        buf.getInt32(),
        buf.getInt32(),
        buf.getInt32()
      ];
      assert.deepStrictEqual(result, expected);
    });

    it('converts a Node Buffer IV to an array of 32‑bit integers', function () {
      const ivBuf = Buffer.from('fedcba9876543210fedcba9876543210', 'hex'); // 32 bytes
      const result = cipherModes.transformIV(ivBuf, blockSize);
      // The function only uses the first 16 bytes (blockSize)
      const expectedBuf = forge.util.createBuffer(ivBuf.slice(0, blockSize));
      const expected = [
        expectedBuf.getInt32(),
        expectedBuf.getInt32(),
        expectedBuf.getInt32(),
        expectedBuf.getInt32()
      ];
      assert.deepStrictEqual(result, expected);
    });

    it('converts a byte‑array (>4 elements) to an array of 32‑bit integers', function () {
      // 20 random bytes (>4) – the function will first turn them into a buffer
      const byteArray = [0x00, 0x11, 0x22, 0x33,
                         0x44, 0x55, 0x66, 0x77,
                         0x88, 0x99, 0xAA, 0xBB,
                         0xCC, 0xDD, 0xEE, 0xFF,
                         0x10, 0x20, 0x30, 0x40];
      const result = cipherModes.transformIV(byteArray, blockSize);
      const buf = forge.util.createBuffer();
      byteArray.forEach(b => buf.putByte(b));
      // only the first 16 bytes are used
      const expected = [
        buf.getInt32(),
        buf.getInt32(),
        buf.getInt32(),
        buf.getInt32()
      ];
      assert.deepStrictEqual(result, expected);
    });

    it('returns the same array when an array of exactly 4 32‑bit ints is supplied', function () {
      const intArray = [0x11223344, 0x55667788, 0x99AABBCC, 0xDDEEFF00];
      const result = cipherModes.transformIV(intArray, blockSize);
      assert.deepStrictEqual(result, intArray);
    });

    it('throws an error when IV length is smaller than the required block size', function () {
      const shortString = 'short'; // less than 16 bytes
      assert.throws(() => {
        cipherModes.transformIV(shortString, blockSize);
      }, /Invalid IV length/);
    });
  });

  /** --------------------------------------------------------------------
   * inc32
   * -------------------------------------------------------------------- */
  describe('inc32', function () {
    it('increments the last 32‑bit word of a block', function () {
      const block = [0, 0, 0, 0];
      cipherModes.inc32(block);
      assert.deepStrictEqual(block, [0, 0, 0, 1]);
    });

    it('wraps around on overflow of the last word', function () {
      const block = [0xAAAAAAAA, 0xBBBBBBBB, 0xCCCCCCCC, 0xFFFFFFFF];
      cipherModes.inc32(block);
      // only the last word should wrap to 0, others unchanged
      assert.deepStrictEqual(block, [0xAAAAAAAA, 0xBBBBBBBB, 0xCCCCCCCC, 0]);
    });

    it('does not affect other words in the block', function () {
      const block = [0x11111111, 0x22222222, 0x33333333, 0x00000000];
      cipherModes.inc32(block);
      assert.deepStrictEqual(block, [0x11111111, 0x22222222, 0x33333333, 1]);
    });
  });

  /** --------------------------------------------------------------------
   * from64To32
   * -------------------------------------------------------------------- */
  describe('from64To32', function () {
    it('converts zero correctly', function () {
      const result = cipherModes.from64To32(0);
      assert.deepStrictEqual(result, [0, 0]);
    });

    it('converts small numbers correctly', function () {
      const result = cipherModes.from64To32(1);
      assert.deepStrictEqual(result, [0, 1]);
    });

    it('converts a value that fits in the low 32 bits', function () {
      const value = 0xFFFFFFFF; // 2^32‑1
      const result = cipherModes.from64To32(value);
      assert.deepStrictEqual(result, [0, 0xFFFFFFFF >>> 0]);
    });

    it('converts a value that spans both high and low words', function () {
      const value = 0x100000000; // 2^32
      const result = cipherModes.from64To32(value);
      assert.deepStrictEqual(result, [1, 0]);
    });

    it('converts a large (but safe) 64‑bit integer correctly', function () {
      const value = 0x123456789ABCDEF; // 0x0123456789ABCDEF
      const high = Math.floor(value / 0x100000000);
      const low = value & 0xFFFFFFFF;
      const result = cipherModes.from64To32(value);
      assert.deepStrictEqual(result, [high, low >>> 0]);
    });

    it('re‑assembles the original number from the two 32‑bit parts', function () {
      // Test a few representative numbers within the safe integer range
      const testValues = [
        0,
        1,
        0x7FFFFFFF,
        0x80000000,
        0xFFFFFFFF,
        0x100000001,
        0x123456789ABCDEFn, // note the trailing n makes it a BigInt; we keep within Number range
        0x1FFFFFFFFFFFFF // max safe integer (2^53‑1)
      ].map(v => Number(v)); // ensure they are Numbers

      testValues.forEach(v => {
        const [hi, lo] = cipherModes.from64To32(v);
        const reconstructed = hi * 0x100000000 + (lo >>> 0);
        assert.strictEqual(reconstructed, v, `failed for ${v}`);
      });
    });
  });
});
