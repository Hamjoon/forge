/**
 * Mocha test suite for the internal utility functions of
 * `node-forge/lib/cipherModes.js`.
 *
 * The functions under test are:
 *   - transformIV(iv, blockSize)
 *   - inc32(block)
 *   - from64To32(num)
 *
 * These functions are not part of the public cipher‑mode API, but they are
 * exported by the module (see the source file) and can be accessed directly
 * after requiring the file.
 *
 * The tests cover normal operation, edge cases and error handling.
 */

const assert = require('assert');
const forge = require('node-forge');
const cipherModes = require('node-forge/lib/cipherModes');

// pull the three internal helpers out of the exported object
const {transformIV, inc32, from64To32} = cipherModes;

// Helper to create a ByteBuffer from a hex string (makes the tests a bit cleaner)
function hexToBuffer(hex) {
  return forge.util.createBuffer(forge.util.hexToBytes(hex));
}

/* -------------------------------------------------------------------------- */
/*  transformIV                                                              */
/* -------------------------------------------------------------------------- */
describe('transformIV', function() {
  const BLOCK_SIZE = 16; // default block size used by the modes

  it('should accept a UTF‑8 string of exactly blockSize bytes and return an int array', function() {
    const ivString = '1234567890abcdef'; // 16 characters → 16 bytes (ASCII)
    const result = transformIV(ivString, BLOCK_SIZE);
    // The result must be an array of 4 32‑bit integers
    assert(Array.isArray(result));
    assert.strictEqual(result.length, BLOCK_SIZE / 4);
    // Verify that the integers correspond to the original bytes
    const expected = hexToBuffer('31323334353637383930616263646566'); // ASCII hex
    const expectedInts = [
      expected.getInt32(),
      expected.getInt32(),
      expected.getInt32(),
      expected.getInt32()
    ];
    assert.deepStrictEqual(result, expectedInts);
  });

  it('should accept a byte array (length > 4) and convert it to an int array', function() {
    const ivArray = [
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77,
      0x88, 0x99, 0xaa, 0xbb,
      0xcc, 0xdd, 0xee, 0xff
    ]; // 16 bytes
    const result = transformIV(ivArray, BLOCK_SIZE);
    const expected = [
      0x00112233,
      0x44556677,
      0x8899aabb,
      0xccddeeff
    ];
    assert.deepStrictEqual(result, expected);
  });

  it('should accept a forge ByteBuffer of correct length', function() {
    const ivBuffer = hexToBuffer('00112233445566778899aabbccddeeff');
    const result = transformIV(ivBuffer, BLOCK_SIZE);
    const expected = [
      0x00112233,
      0x44556677,
      0x8899aabb,
      0xccddeeff
    ];
    assert.deepStrictEqual(result, expected);
  });

  it('should throw an Error when the IV is shorter than the block size', function() {
    const shortString = 'short'; // 5 bytes < 16
    assert.throws(() => transformIV(shortString, BLOCK_SIZE),
      /Invalid IV length/);
  });

  it('should correctly handle a Uint8Array (treated as an array of bytes)', function() {
    const uint8 = new Uint8Array([
      0xde, 0xad, 0xbe, 0xef,
      0xca, 0xfe, 0xba, 0xbe,
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77
    ]);
    const result = transformIV(uint8, BLOCK_SIZE);
    const expected = [
      0xdeadbeef,
      0xcafebabe,
      0x00112233,
      0x44556677
    ];
    assert.deepStrictEqual(result, expected);
  });
});

/* -------------------------------------------------------------------------- */
/*  inc32                                                                    */
/* -------------------------------------------------------------------------- */
describe('inc32', function() {
  it('should increment the last 32‑bit word of a block', function() {
    const block = [0x11111111, 0x22222222, 0x33333333, 0x00000000];
    inc32(block);
    assert.deepStrictEqual(block, [0x11111111, 0x22222222, 0x33333333, 0x00000001]);
  });

  it('should wrap around to 0 when the last word overflows 0xFFFFFFFF', function() {
    const block = [0xaaaaaaaa, 0xbbbbbbbb, 0xcccccccc, 0xffffffff];
    inc32(block);
    assert.deepStrictEqual(block, [0xaaaaaaaa, 0xbbbbbbbb, 0xcccccccc, 0x00000000]);
  });

  it('should leave all other words untouched', function() {
    const block = [0x0, 0x0, 0x0, 0x7fffffff];
    inc32(block);
    assert.deepStrictEqual(block, [0x0, 0x0, 0x0, 0x80000000]);
  });
});

/* -------------------------------------------------------------------------- */
/*  from64To32                                                               */
/* -------------------------------------------------------------------------- */
describe('from64To32', function() {
  it('should split a 64‑bit number into high and low 32‑bit parts', function() {
    // 0x12345678_9ABCDEF0 = 1311768467463790320 decimal
    const num = 0x123456789ABCDEF0;
    const result = from64To32(num);
    const expected = [0x12345678, 0x9ABCDEF0];
    assert.deepStrictEqual(result, expected);
  });

  it('should handle numbers that fit into a single 32‑bit word (high part = 0)', function() {
    const num = 0x7FFFFF; // 8,388,607 decimal
    const result = from64To32(num);
    const expected = [0x0, 0x007FFFFF];
    assert.deepStrictEqual(result, expected);
  });

  it('should work for the maximum safe integer in JavaScript (2^53‑1)', function() {
    const maxSafe = Number.MAX_SAFE_INTEGER; // 9007199254740991 = 0x1FFFFFFFFFFFFF
    const result = from64To32(maxSafe);
    // Compute expected high/low manually
    const high = Math.floor(maxSafe / 0x100000000);
    const low = maxSafe & 0xFFFFFFFF;
    const expected = [high, low];
    assert.deepStrictEqual(result, expected);
  });

  it('should correctly process zero', function() {
    const result = from64To32(0);
    assert.deepStrictEqual(result, [0, 0]);
  });
});
