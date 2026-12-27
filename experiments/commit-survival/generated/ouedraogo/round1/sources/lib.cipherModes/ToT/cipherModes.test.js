/**
 * Mocha test suite for the internal utility functions of
 * `node-forge/lib/cipherModes.js`:
 *   - transformIV
 *   - inc32
 *   - from64To32
 *
 * The functions are not part of the public API but are exposed by the
 * module (as `cipherModes.transformIV`, etc.) so they can be unit‑tested.
 *
 * The tests cover:
 *   • Typical valid inputs
 *   • Edge cases (empty buffers, maximum values, overflow handling)
 *   • Error scenarios (invalid IV length, wrong types)
 *
 * Run with:
 *   $ mocha cipherModes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

describe('cipherModes utility functions', function () {
  /**
   * Helper to create a 16‑byte Buffer (the default block size) filled with
   * incremental values 0x00, 0x01, …, 0x0F.
   */
  function makeIncrementalBuffer() {
    const b = forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      b.putByte(i);
    }
    return b;
  }

  describe('transformIV', function () {
    const blockSize = 16; // default used by the module

    it('should accept a string of sufficient length and return an int array', function () {
      const ivString = 'abcdefghijklmnop'; // 16 chars -> 16 bytes
      const result = cipherModes.transformIV(ivString, blockSize);
      // Expected: 4 32‑bit ints (big‑endian)
      const expected = [
        ivString.charCodeAt(0) << 24 |
        ivString.charCodeAt(1) << 16 |
        ivString.charCodeAt(###Test START##
/**
 * Mocha test suite for the internal utility functions of
 * `node-forge/lib/cipherModes.js`:
 *   - transformIV
 *   - inc32
 *   - from64To32
 *
 * The functions are not part of the public API but are exposed by the
 * module (as `cipherModes.transformIV`, etc.) so they can be unit‑tested.
 *
 * The tests cover:
 *   • Typical valid inputs
 *   • Edge cases (empty buffers, maximum values, overflow handling)
 *   • Error scenarios (invalid IV length, wrong types)
 *
 * Run with:
 *   $ mocha cipherModes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

describe('cipherModes utility functions', function () {
  /**
   * Helper to create a 16‑byte Buffer (the default block size) filled with
   * incremental values 0x00, 0x01, …, 0x0F.
   */
  function makeIncrementalBuffer() {
    const b = forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      b.putByte(i);
    }
    return b;
  }

  describe('transformIV', function () {
    const blockSize = 16; // default used by the module

    it('should accept a string of sufficient length and return an int array', function () {
      const ivString = 'abcdefghijklmnop'; // 16 chars -> 16 bytes
      const result = cipherModes.transformIV(ivString, blockSize);
      // Expected: 4 32‑bit ints (big‑endian)
      const expected = [
        ivString.charCodeAt(0) << 24 |
        ivString.charCodeAt(1) << 16 |
        ivString.charCodeAt(2) << 8 |
        ivString.charCodeAt(3),

        ivString.charCodeAt(4) << 24 |
        ivString.charCodeAt(5) << 16 |
        ivString.charCodeAt(###Test START##
/**
 * Mocha test suite for the internal utility functions of
 * `node-forge/lib/cipherModes.js`:
 *   - transformIV
 *   - inc32
 *   - from64To32
 *
 * The functions are not part of the public API but are exposed by the
 * module (as `cipherModes.transformIV`, etc.) so they can be unit‑tested.
 *
 * The tests cover:
 *   • Typical valid inputs
 *   • Edge cases (empty buffers, maximum values, overflow handling)
 *   • Error scenarios (invalid IV length, wrong types)
 *
 * Run with:
 *   $ mocha cipherModes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

describe('cipherModes utility functions', function () {
  /**
   * Helper to create a 16‑byte Buffer (the default block size) filled with
   * incremental values 0x00, 0x01, …, 0x0F.
   */
  function makeIncrementalBuffer() {
    const b = forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      b.putByte(i);
    }
    return b;
  }

  describe('transformIV', function () {
    const blockSize = 16; // default used by the module

    it('should accept a string of sufficient length and return an int array', function () {
      const ivString = 'abcdefghijklmnop'; // 16 chars -> 16 bytes
      const result = cipherModes.transformIV(ivString, blockSize);
      // Expected: 4 32‑bit ints (big‑endian)
      const expected = [
        ivString.charCodeAt(0) << 24 |
        ivString.charCodeAt(1) << 16 |
        ivString.charCodeAt(2) << 8 |
        ivString.charCodeAt(3),

        ivString.charCodeAt(4) << 24 |
        ivString.charCodeAt(5) << 16 |
        ivString.charCodeAt(6) << 8 |
        ivString.charCodeAt(7),

        ivString.charCodeAt(8) << 24 |
        ivString.charCodeAt(9) << 16 |
        ivString.charCodeAt(###Test START##
/**
 * Mocha test suite for the internal utility functions of
 * `node-forge/lib/cipherModes.js`:
 *   - transformIV
 *   - inc32
 *   - from64To32
 *
 * The functions are not part of the public API but are exposed by the
 * module (as `cipherModes.transformIV`, etc.) so they can be unit‑tested.
 *
 * The tests cover:
 *   • Typical valid inputs
 *   • Edge cases (empty buffers, maximum values, overflow handling)
 *   • Error scenarios (invalid IV length, wrong types)
 *
 * Run with:
 *   $ mocha cipherModes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

describe('cipherModes utility functions', function () {
  /**
   * Helper to create a 16‑byte Buffer (the default block size) filled with
   * incremental values 0x00, 0x01, …, 0x0F.
   */
  function makeIncrementalBuffer() {
    const b = forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      b.putByte(i);
    }
    return b;
  }

  describe('transformIV', function () {
    const blockSize = 16; // default used by the module

    it('should accept a string of sufficient length and return an int array', function () {
      const ivString = 'abcdefghijklmnop'; // 16 chars -> 16 bytes
      const result = cipherModes.transformIV(ivString, blockSize);
      // Expected: 4 32‑bit ints (big‑endian)
      const expected = [
        ivString.charCodeAt(0) << 24 |
        ivString.charCodeAt(1) << 16 |
        ivString.charCodeAt(2) << 8 |
        ivString.charCodeAt(3),

        ivString.charCodeAt(4) << 24 |
        ivString.charCodeAt(5) << 16 |
        ivString.charCodeAt(6) << 8 |
        ivString.charCodeAt(7),

        ivString.charCodeAt(8) << 24 |
        ivString.charCodeAt(9) << 16 |
        ivString.charCodeAt(10) << 8 |
        ivString.charCodeAt(11),

        ivString.charCodeAt(12) << 24 |
        ivString.charCodeAt(13) << 16 |
        ivString.charCodeAt(###Test START##
/**
 * Mocha test suite for the internal utility functions of
 * `node-forge/lib/cipherModes.js`:
 *   - transformIV
 *   - inc32
 *   - from64To32
 *
 * The functions are not part of the public API but are exposed by the
 * module (as `cipherModes.transformIV`, etc.) so they can be unit‑tested.
 *
 * The tests cover:
 *   • Typical valid inputs
 *   • Edge cases (empty buffers, maximum values, overflow handling)
 *   • Error scenarios (invalid IV length, wrong types)
 *
 * Run with:
 *   $ mocha cipherModes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

describe('cipherModes utility functions', function () {
  /**
   * Helper to create a 16‑byte Buffer (the default block size) filled with
   * incremental values 0x00, 0x01, …, 0x0F.
   */
  function makeIncrementalBuffer() {
    const b = forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      b.putByte(i);
    }
    return b;
  }

  describe('transformIV', function () {
    const blockSize = 16; // default used by the module

    it('should accept a string of sufficient length and return an int array', function () {
      const ivString = 'abcdefghijklmnop'; // 16 chars -> 16 bytes
      const result = cipherModes.transformIV(ivString, blockSize);
      // Expected: 4 32‑bit ints (big‑endian)
      const expected = [
        ivString.charCodeAt(0) << 24 |
        ivString.charCodeAt(1) << 16 |
        ivString.charCodeAt(2) << 8 |
        ivString.charCodeAt(3),

        ivString.charCodeAt(4) << 24 |
        ivString.charCodeAt(5) << 16 |
        ivString.charCodeAt(6) << 8 |
        ivString.charCodeAt(7),

        ivString.charCodeAt(8) << 24 |
        ivString.charCodeAt(9) << 16 |
        ivString.charCodeAt(10) << 8 |
        ivString.charCodeAt(11),

        ivString.charCodeAt(12) << 24 |
        ivString.charCodeAt(13) << 16 |
        ivString.charCodeAt(14) << 8 |
        ivString.charCodeAt(15)
      ];
      assert.deepStrictEqual(result, expected);
    });

    it('should accept a forge Buffer and return an int array', function () {
      const buf = makeIncrementalBuffer(); // 0x00 … 0x0F
      const result = cipherModes.transformIV(buf, blockSize);
      const expected = [
        0x00010203,
        0x04050607,
        0x08090a0b,
        0x0c0d0e0f
      ];
      assert.deepStrictEqual(result, expected);
    });

    it('should accept an Uint8Array (treated as a plain array) longer than 4', function () {
      // Simulate an array of bytes > 4 (the code treats any array >4 as a byte array)
      const byteArray = [];
      for (let i = 0; i < 16; ++i) {
        byteArray.push(i);
      }
      const result = cipherModes.transformIV(byteArray, blockSize);
      const expected = [
        0x00010203,
        0x04050607,
        0x08090a0b,
        0x0c0d0e0f
      ];
      assert.deepStrictEqual(result, expected);
    });

    it('should accept an already‑converted int array (length >= 4)', function () {
      const intArray = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
      const result = cipherModes.transformIV(intArray, blockSize);
      assert.deepStrictEqual(result, intArray);
    });

    it('should throw an error when IV length is smaller than blockSize', function () {
      const shortBuf = forge.util.createBuffer();
      shortBuf.putBytes('short'); // 5 bytes
      assert.throws(() => {
        cipherModes.transformIV(shortBuf, blockSize);
      }, /Invalid IV length/);
    });

    it('should throw an error when IV is of an unsupported type', function () {
      assert.throws(() => {
        cipherModes.transformIV(12345, blockSize);
      }, /Invalid IV length/);
    });
  });

  describe('inc32', function () {
    it('should increment the last 32‑bit word only', function () {
      const block = [0x11111111, 0x22222222, 0x33333333, 0x00000000];
      cipherModes.inc32(block);
      assert.deepStrictEqual(block, [0x11111111, 0x22222222, 0x33333333, 0x00000001]);
    });

    it('should wrap around on overflow (mod 2^32)', function () {
      const block = [0xaaaaaa, 0xffffffff];
      cipherModes.inc32(block);
      assert.deepStrictEqual(block, [0xaaaaaa, 0x00000000]);
    });

    it('should leave earlier words untouched', function () {
      const block = [0xdeadbeef, 0xcafebabe, 0x0, 0x12345678];
      const copy = block.slice();
      cipherModes.inc32(block);
      assert.strictEqual(block[0], copy[0]);
      assert.strictEqual(block[1], copy[1]);
      assert.strictEqual(block[2], copy[2]);
    });
  });

  describe('from64To32', function () {
    it('should split zero correctly', function () {
      assert.deepStrictEqual(cipherModes.from64To32(0), [0, 0]);
    });

    it('should split a 32‑bit number correctly (high part = 0)', function () {
      const n = 0xFFFFFFFF; // 4294967295
      assert.deepStrictEqual(cipherModes.from64To32(n), [0, 0xFFFFFFFF]);
    });

    it('should split 0x1_0000_0000 (2^32) correctly', function () {
      const n = 0x100000000; // 4294967296
      assert.deepStrictEqual(cipherModes.from64To32(n), [1, 0]);
    });

    it('should split a typical 64‑bit safe integer', function () {
      // Use a value safely representable in JS (≤ 2^53‑1)
      const n = 0x12345678_9ABCDEF; // 0x0123456789ABCDEF = 81985529216486895
      const expectedHigh = Math.floor(n / 0x100000000);
      const expectedLow = n & 0xFFFFFFFF;
      assert.deepStrictEqual(cipherModes.from64To32(n), [expectedHigh, expectedLow]);
    });

    it('should handle the maximum safe integer (2^53‑1)', function () {
      const n = Number.MAX_SAFE_INTEGER; // 9007199254740991
      const high = Math.floor(n / 0x100000000);
      const low = n & 0xFFFFFFFF;
      assert.deepStrictEqual(cipherModes.from64To32(n), [high, low]);
    });
  });
});
