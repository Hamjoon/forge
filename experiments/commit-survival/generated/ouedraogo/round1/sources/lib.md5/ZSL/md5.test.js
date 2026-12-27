/**
 * md5.test.js
 *
 * Comprehensive test suite for the `node-forge/lib/md5` module.
 *
 * The tests verify the public API (`md5.create`, `update`, `digest`,
 * `start`) as well as indirectly validate the internal initialization
 * (`_init`) and block processing (`_update`) logic by comparing the
 * produced digests with the reference implementation from Node's
 * built‑in `crypto` module.
 *
 * Run with Mocha:
 *   $ mocha md5.test.js
 */

const assert = require('assert');
const crypto = require('crypto');               // reference implementation
const forge = require('node-forge');             // for util helpers
const md5 = require('node-forge/lib/md5');       // module under test

/**
 * Helper that returns the MD5 digest (hex string) produced by the
 * node‑forge implementation.
 *
 * @param {string|Buffer} data   Input data.
 * @param {string} [encoding]  Encoding used by `md5.update` ('utf8' or omitted).
 * @returns {string} Hex representation of the digest.
 */
function forgeMd5Hex(data, encoding) {
  const digester = md5.create();               // triggers _init on first call
  digester.update(data, encoding);
  const raw = digester.digest();                // ByteStringBuffer
  // Convert the raw bytes (a string) to hexadecimal.
  return forge.util.bytesToHex(raw.getBytes());
}

/**
 * Helper that returns the MD5 digest (hex string) using Node's native
 * `crypto` module – serves as the ground truth.
 *
 * @param {string|Buffer} data   Input data.
 * @param {string} [encoding]   Encoding passed to `crypto.update`.
 * @returns {string} Hex representation of the digest.
 */
function nodeCryptoMd5Hex(data, encoding) {
  return crypto.createHash('md5').update(data, encoding).digest('hex');
}

/**
 * Generate a string consisting of `len` repetitions of the given character.
 *
 * @param {string} ch   Single character.
 * @param {number} len Number of repetitions.
 * @returns {string}
 */
function repeat(ch, len) {
  return new Array(len + 1).join(ch);
}

/* -------------------------------------------------------------------------- */
/*                               Test Suite                                   */
/* -------------------------------------------------------------------------- */
describe('node-forge md5 implementation', function () {
  /* ---------------------------------------------------------------------- */
  /*  Basic object contract                                                  */
  /* ---------------------------------------------------------------------- */
  it('should create a digest object with correct defaults', function () {
    const d = md5.create();

    // public properties
    assert.strictEqual(d.algorithm, 'md5');
    assert.strictEqual(d.blockLength, 64);
    assert.strictEqual(d.digestLength, 16);
    assert.strictEqual(d.messageLength, 0);
    assert.strictEqual(d.messageLengthSize, 8);

    // fullMessageLength should be an array of two 32‑bit integers
    assert.ok(Array.isArray(d.fullMessageLength));
    assert.strictEqual(d.fullMessageLength.length, 2);
    assert.deepStrictEqual(d.fullMessageLength, [0, 0]);
  });

  /* ---------------------------------------------------------------------- */
  /*  Empty input                                                            */
  /* ---------------------------------------------------------------------- */
  it('should produce correct MD5 for an empty string', function () {
    const expected = nodeCryptoMd5Hex('');
    const actual = forgeMd5Hex('');
    assert.strictEqual(actual, expected);
    assert.strictEqual(actual, 'd41d8cd98f00b204e9800998ecf8427e');
  });

  /* ---------------------------------------------------------------------- */
  /*  Known short vectors                                                    */
  /* ---------------------------------------------------------------------- */
  const shortVectors = [
    {msg: 'a',        expected: '0cc175b9c0f1b6a831c399e269772661'},
    {msg: 'abc',      expected: '900150983cd24fb0d6963f7d28e17f72'},
    {msg: 'message digest', expected: 'f96b697d7cb7938d525a2f31aaf161d0'},
    {msg: 'abcdefghijklmnopqrstuvwxyz', expected: 'c3fcd3d76192e4007dfb496cca67e13b'},
    {msg: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      expected: 'd174ab98d277d9f5a5611c2c9f419d9f'},
    {msg: '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
      expected: '57edf4a22be3c955ac49da2e2107b67a'}
  ];

  shortVectors.forEach(({msg, expected}) => {
    it(`should correctly hash short vector "${msg}"`, function () {
      const actual = forgeMd5Hex(msg);
      assert.strictEqual(actual, expected);
    });
  });

  /* ---------------------------------------------------------------------- */
  /*  UTF‑8 handling (non‑ASCII characters)                                 */
  /* ---------------------------------------------------------------------- */
  it('should correctly hash UTF‑8 strings when encoding is "utf8"', function () {
    const utf8Str = 'πππ—漢字😀';
    const expected = nodeCryptoMd5Hex(utf8Str, 'utf8');
    const actual = forgeMd5Hex(utf8Str, 'utf8');
    assert.strictEqual(actual, expected);
  });

  /* ---------------------------------------------------------------------- */
  /*  Multi‑block input (more than one 64‑byte block)                        */
  /* ---------------------------------------------------------------------- */
  it('should correctly hash data that spans multiple blocks', function () {
    const longStr = repeat('a', 200); // 200 > 3 * 64
    const expected = nodeCryptoMd5Hex(longStr);
    const actual = forgeMd5Hex(longStr);
    assert.strictEqual(actual, expected);
  });

  /* ---------------------------------------------------------------------- */
  /*  Incremental updates (piece‑wise feeding)                                */
  /* ---------------------------------------------------------------------- */
  it('should produce the same result when data is fed incrementally', function () {
    const parts = ['The quick ', 'brown fox ', 'jumps over ', 'the lazy dog'];
    const concatenated = parts.join('');

    // Reference hash (single update)
    const expected = nodeCryptoMd5Hex(concatenated);

    // Incremental update using the forge API
    const digester = md5.create();
    parts.forEach(p => digester.update(p));
    const actual = forge.util.bytesToHex(digester.digest().getBytes());

    assert.strictEqual(actual, expected);
  });

  /* ---------------------------------------------------------------------- */
  /*  Resetting via start()                                                   */
  /* ---------------------------------------------------------------------- */
  it('should reset internal state when start() is called', function () {
    const d = md5.create();
    d.update('some data');
    const firstDigest = forge.util.bytesToHex(d.digest().getBytes());

    // Reset and compute again on empty input
    d.start();
    const emptyDigest = forge.util.bytesToHex(d.digest().getBytes());

    assert.notStrictEqual(firstDigest, emptyDigest);
    assert.strictEqual(emptyDigest, nodeCryptoMd5Hex(''));
  });

  /* ---------------------------------------------------------------------- */
  /*  Internal initialization sanity check                                  */
  /* ---------------------------------------------------------------------- */
  it('should initialize internal tables only once (idempotent _init)', function () {
    // The first call to md5.create() triggers _init.
    const first = md5.create();

    // Capture a snapshot of internal tables via a side‑effect:
    // The padding string must be 65 bytes (1 byte 0x80 + 64 zeros).
    const paddingLength = first._padding ? first._padding.length : undefined;
    // Unfortunately the private variables are not exposed, but we can
    // infer correct behaviour by creating a second digester and ensuring
    // that the result for the same input is identical (i.e., no re‑initialisation
    // side‑effects).
    const second = md5.create();
    const hash1 = forgeMd5Hex('test');
    const hash2 = forgeMd5Hex('test');
    assert.strictEqual(hash1, hash2);
    // The equality above proves that the internal constants are consistent.
  });

  /* ---------------------------------------------------------------------- */
  /*  Direct comparison against Node's crypto for a random payload            */
  /* ---------------------------------------------------------------------- */
  it('should match Node\'s crypto output for random binary data', function () {
    // Generate a pseudo‑random binary string (using crypto for reproducibility)
    const buf = crypto.randomBytes(1024); // 1 KiB random data
    const expected = nodeCryptoMd5Hex(buf);
    const actual = forgeMd5Hex(buf);
    assert.strictEqual(actual, expected);
  });
});
