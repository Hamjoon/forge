/**
 * Mocha test suite for the `node-forge/lib/md5` module.
 *
 * The suite validates:
 *   • Exported API (`md5.create`) and its public methods.
 *   • Correct MD5 digests for known vectors.
 *   • Behaviour of `update` with different encodings and chunking.
 *   • Edge‑cases such as empty input, very large input (buffer compacting),
 *     non‑ASCII UTF‑8 strings and error handling for invalid arguments.
 *   • That internal helpers (`_init`, `_update`) are exercised via the
 *     public API (they are not exported directly).
 *
 * The tests use only Node built‑in modules (`assert`, `crypto`) and the
 * `node‑forge` package itself.
 */

const assert = require('assert');
const crypto = require('crypto');               // reference implementation
const md5 = require('node-forge/lib/md5');      // module under test

/**
 * Helper – converts a Forge ByteStringBuffer (the result of `digest()`)
 * to a hex string, matching the output of Node's `crypto.createHash`.
 *
 * @param {Object} buf Forge buffer returned by `md.digest()`
 * @returns {string} Hexadecimal representation
 */
function toHex(buf) {
  // Forge buffers expose `toHex()`; fallback to manual conversion if missing.
  return typeof buf.toHex === 'function' ? buf.toHex() : Buffer.from(buf.getBytes(), 'binary').toString('hex');
}

/**
 * Returns the MD5 hex digest of `msg` using Node's native crypto module.
 * This is used as the authoritative reference for all test vectors.
 *
 * @param {string|Buffer} msg
 * @param {string} [encoding='utf8'] – only relevant when `msg` is a string.
 * @returns {string}
 */
function nativeMd5Hex(msg, encoding = 'utf8') {
  return crypto.createHash('md5').update(msg, encoding).digest('hex');
}

/**
 * -------------------------------------------------------------------------
 * Exported functions (public API) – extracted from the source.
 *
 *   md5.create() → object with the following methods:
 *       - start()
 *       - update(msg, encoding?)
 *       - digest()
 *
 * The object also carries meta‑properties (algorithm, blockLength, …) but
 * they are not required for functional testing.
 * -------------------------------------------------------------------------
 */

describe('node-forge MD5 implementation (lib/md5.js)', function () {

  // -----------------------------------------------------------------------
  // Basic sanity checks for the exported factory.
  // -----------------------------------------------------------------------
  it('should export a `create` function that returns a digest object', function () {
    assert.strictEqual(typeof md5.create, 'function', 'md5.create should be a function');

    const dig = md5.create();
    assert.strictEqual(typeof dig, 'object', 'md5.create() should return an object');
    assert.strictEqual(typeof dig.start, 'function', 'digest object must have start()');
    assert.strictEqual(typeof dig.update, 'function', 'digest object must have update()');
    assert.strictEqual(typeof dig.digest, 'function', 'digest object must have digest()');
  });

  // -----------------------------------------------------------------------
  // Known‑answer tests (KAT) – verify correctness against the official vectors.
  // -----------------------------------------------------------------------
  const knownVectors = [
    {msg: '',               expected: 'd41d8cd98f00b204e9800998ecf8427e'},
    {msg: 'a',              expected: '0cc175b9c0f1b6a831c399e269772661'},
    {msg: 'abc',            expected: '900150983cd24fb0d6963f7d28e17f72'},
    {msg: 'message digest', expected: 'f96b697d7cb7938d525a2f31aaf161d0'},
    {msg: 'abcdefghijklmnopqrstuvwxyz', expected: 'c3fcd3d76192e4007dfb496cca67e13b'},
    {msg: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
     expected: 'd174ab98d277d9f5a5611c2c9f419d9f'},
    {msg: '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
     expected: '57edf4a22be3c955ac49da2e2107b67a'}
  ];

  knownVectors.forEach(({msg, expected}) => {
    it(`should correctly hash the ASCII string "${msg}"`, function () {
      const dig = md5.create().update(msg, 'raw'); // raw = no extra encoding
      const result = toHex(dig.digest());
      assert.strictEqual(result, expected);
    });
  });

  // -----------------------------------------------------------------------
  // UTF‑8 handling – non‑ASCII characters.
  // -----------------------------------------------------------------------
  it('should correctly hash a UTF‑8 string when encoding is set to "utf8"', function () {
    const unicode = 'πøß漢字🌍'; // diverse Unicode characters
    const expected = nativeMd5Hex(unicode, 'utf8');

    const dig = md5.create().update(unicode, 'utf8');
    const result = toHex(dig.digest());

    assert.strictEqual(result, expected);
  });

  // -----------------------------------------------------------------------
  // Incremental updates – split input into many chunks.
  // -----------------------------------------------------------------------
  it('should produce the same digest when input is supplied in multiple updates', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const expected = nativeMd5Hex(msg, 'utf8');

    const dig = md5.create();
    // split the message into three arbitrary parts
    dig.update(msg.slice(0, 10), 'utf8')
       .update(msg.slice(10, 20), 'utf8')
       .update(msg.slice(20), 'utf8');

    const result = toHex(dig.digest());
    assert.strictEqual(result, expected);
  });

  // -----------------------------------------------------------------------
  // Empty input – ensures that start() correctly resets internal state.
  // -----------------------------------------------------------------------
  it('should return the known hash for an empty message', function () {
    const expected = nativeMd5Hex('');
    const dig = md5.create(); // start() called automatically
    const result = toHex(dig.digest());
    assert.strictEqual(result, expected);
  });

  // -----------------------------------------------------------------------
  // Resetting the digest object with start().
  // -----------------------------------------------------------------------
  it('should reset internal state when start() is called', function () {
    const first = md5.create().update('first', 'utf8').digest();
    const firstHex = toHex(first);

    const d = md5.create();
    d.update('something', 'utf8');
    d.start(); // reset
    const secondHex = toHex(d.update('second', 'utf8').digest());

    assert.notStrictEqual(firstHex, secondHex, 'Hashes after reset should differ');
    assert.strictEqual(secondHex, nativeMd5Hex('second', 'utf8'));
  });

  // -----------------------------------------------------------------------
  // Very large input – triggers internal buffer compaction (> 2 KiB).
  // -----------------------------------------------------------------------
  it('should correctly hash a large input (> 2 KiB) and trigger buffer compacting', function () {
    const large = 'a'.repeat(5000); // 5 KB > 2 KB threshold
    const expected = nativeMd5Hex(large, 'utf8');

    const dig = md5.create().update(large, 'utf8');
    const result = toHex(dig.digest());

    assert.strictEqual(result, expected);
  });

  // -----------------------------------------------------------------------
  // Calling digest() multiple times – should be idempotent.
  // -----------------------------------------------------------------------
  it('should return the same digest on subsequent calls without mutating state', function () {
    const d = md5.create().update('repeatable', 'utf8');
    const first = toHex(d.digest());
    const second = toHex(d.digest()); // second call
    assert.strictEqual(first, second);
  });

  // -----------------------------------------------------------------------
  // Invalid argument handling – update() expects a string/byte‑compatible value.
  // -----------------------------------------------------------------------
  it('should throw a TypeError when update() receives undefined', function () {
    const d = md5.create();
    assert.throws(() => d.update(undefined), TypeError);
  });

  it('should throw a TypeError when update() receives a non‑string, non‑buffer object', function () {
    const d = md5.create();
    assert.throws(() => d.update({foo: 'bar'}), TypeError);
  });

  // -----------------------------------------------------------------------
  // Internal helpers exercised indirectly:
  //   • _init() is invoked on the first call to md5.create()
  //   • _update() is exercised via update() and digest()
  // The correctness of those helpers is verified by the above functional tests.
  // -----------------------------------------------------------------------
});
