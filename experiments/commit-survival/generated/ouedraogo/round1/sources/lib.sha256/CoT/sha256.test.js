/**
 * Mocha test suite for the `sha256` module of node‑forge.
 *
 * The module exports a single factory function:
 *
 *   sha256.create() → { start, update, digest, … }
 *
 * The returned digest object implements the standard SHA‑256 API:
 *   - start()   – (re)initialises the internal state.
 *   - update(msg, encoding?) – feeds data (raw or UTF‑8 encoded) into the hash.
 *   - digest()  – finalises the hash and returns a Forge byte buffer.
 *
 * The internal helpers `_init` and `_update` are **not** exported, therefore
 * they are exercised indirectly through the public API.
 *
 * The tests verify:
 *   1. Correctness against Node’s built‑in crypto implementation for a variety
 *      of inputs (including edge cases such as empty strings, Unicode data and
 *      very large messages).
 *   2. Proper handling of multiple `update` calls, the `utf8` encoding flag,
 *      and state reset via `start`.
 *   3. Idempotence of `digest` and stability of the object after a digest.
 *
 * Only Node built‑in modules (`assert`, `crypto`) and the `node-forge` package
 * are used – no third‑party test helpers.
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const sha256 = require('node-forge/lib/sha256');   // the module under test

/**
 * Helper: compute a SHA‑256 hash using Node’s crypto (reference implementation)
 * and return the result as a hex string.
 *
 * @param {string|Buffer} data – input data
 * @param {string} [encoding] – if 'utf8' treat `data` as UTF‑8 string
 * @returns {string} hex representation of the SHA‑256 digest
 */
function referenceHash(data, encoding) {
  const hash = crypto.createHash('sha256');
  if (encoding === 'utf8') {
    // Node’s crypto expects a string when encoding is specified.
    hash.update(data, 'utf8');
  } else {
    // raw bytes – ensure we pass a Buffer
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'binary');
    hash.update(buf);
  }
  return hash.digest('hex');
}

/**
 * Helper: convert a Forge byte buffer (returned by `md.digest()`) to a hex string.
 *
 * @param {forge.util.ByteStringBuffer} buf
 * @returns {string}
 */
function forgeBufferToHex(buf) {
  // `buf.getBytes()` returns a binary string; Forge provides a utility for hex.
  return forge.util.bytesToHex(buf.getBytes());
}

/**
 * Create a new SHA‑256 digest object, feed it `msg` (optionally with UTF‑8 encoding)
 * in one or more calls, and return the resulting hex digest.
 *
 * @param {Array<{msg:string|Buffer, enc?:string}>} chunks – data pieces
 * @returns {string} hex digest produced by node‑forge
 */
function forgeDigest(chunks) {
  const md = sha256.create(); // automatically starts the digest
  chunks.forEach(chunk => {
    md.update(chunk.msg, chunk.enc);
  });
  return forgeBufferToHex(md.digest());
}

/* -------------------------------------------------------------------------- *
 * Exported API – list of functions (for documentation / sanity‑check)
 * -------------------------------------------------------------------------- *
 *
 *   sha256.create() → {
 *     algorithm: 'sha256',
 *     blockLength: 64,
 *     digestLength: 32,
 *     messageLength: 0,
 *     fullMessageLength: Array(2),
 *     messageLengthSize: 8,
 *
 *     start(): this,
 *     update(msg, encoding?): this,
 *     digest(): forge.util.ByteStringBuffer
 *   }
 *
 * No other symbols are exported from the module.
 */

/* -------------------------------------------------------------------------- *
 * Test Suite
 * -------------------------------------------------------------------------- */
describe('node-forge sha256 module', function () {

  /* ---------------------------------------------------------------------- *
   * 1. Basic correctness – compare against Node’s crypto for well‑known vectors
   * ---------------------------------------------------------------------- */
  const basicVectors = [
    { desc: 'empty string', chunks: [{msg: ''}], expected: referenceHash('') },
    { desc: 'ASCII short text', chunks: [{msg: 'abc'}], expected: referenceHash('abc') },
    {
      desc: 'ASCII long sentence',
      chunks: [{msg: 'The quick brown fox jumps over the lazy dog'}],
      expected: referenceHash('The quick brown fox jumps over the lazy dog')
    },
    {
      desc: 'Unicode characters (UTF‑8 flag)',
      chunks: [{msg: '✓ à la mode', enc: 'utf8'}],
      expected: referenceHash('✓ à la mode', 'utf8')
    }
  ];

  basicVectors.forEach(v => {
    it(`should correctly hash ${v.desc}`, function () {
      const got = forgeDigest(v.chunks);
      assert.strictEqual(got, v.expected);
    });
  });

  /* ---------------------------------------------------------------------- *
   * 2. Multiple updates – data split across several calls
   * ---------------------------------------------------------------------- */
  it('should produce the same hash when data is split across updates', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const ref = referenceHash(msg);

    // split the message into three arbitrary parts
    const parts = [
      {msg: msg.slice(0, 10)},
      {msg: msg.slice(10, 30)},
      {msg: msg.slice(30)}
    ];

    const got = forgeDigest(parts);
    assert.strictEqual(got, ref);
  });

  /* ---------------------------------------------------------------------- *
   * 3. UTF‑8 encoding flag – ensure non‑ASCII characters are handled correctly
   * ---------------------------------------------------------------------- */
  it('should correctly handle UTF‑8 encoded updates', function () {
    const msg = 'こんにちは世界'; // "Hello World" in Japanese
    const ref = referenceHash(msg, 'utf8');

    const got = forgeDigest([{msg, enc: 'utf8'}]);
    assert.strictEqual(got, ref);
  });

  /* ---------------------------------------------------------------------- *
   * 4. Large input (> 2 KB) – triggers internal buffer compaction logic
   * ---------------------------------------------------------------------- */
  it('should correctly hash a large message ( > 2048 bytes )', function () {
    // 10 KB of repeating pattern
    const pattern = '1234567890abcdef';
    const repetitions = Math.ceil(10 * 1024 / pattern.length);
    const largeMsg = pattern.repeat(repetitions).slice(0, 10 * 1024);

    const ref = referenceHash(largeMsg);
    const got = forgeDigest([{msg: largeMsg}]);

    assert.strictEqual(got, ref);
  });

  /* ---------------------------------------------------------------------- *
   * 5. State reset via start() – after a digest the object can be reused
   * ---------------------------------------------------------------------- */
  it('should reset internal state when start() is called', function () {
    const md = sha256.create();

    // first hash
    md.update('first');
    const firstHash = forgeBufferToHex(md.digest());

    // reset and hash a different message
    md.start();
    md.update('second');
    const secondHash = forgeBufferToHex(md.digest());

    // verify that the two hashes differ and match reference values
    assert.notStrictEqual(firstHash, secondHash);
    assert.strictEqual(firstHash, referenceHash('first'));
    assert.strictEqual(secondHash, referenceHash('second'));
  });

  /* ---------------------------------------------------------------------- *
   * 6. Idempotent digest – calling digest() multiple times yields the same value
   * ---------------------------------------------------------------------- */
  it('should return the same digest on successive calls without state change', function () {
    const md = sha256.create();
    md.update('repeatable');

    const first = forgeBufferToHex(md.digest());
    const second = forgeBufferToHex(md.digest()); // second call on same object

    assert.strictEqual(first, second);
    assert.strictEqual(first, referenceHash('repeatable'));
  });

  /* ---------------------------------------------------------------------- *
   * 7. Edge case – updating with an empty string does not break the algorithm
   * ---------------------------------------------------------------------- */
  it('should handle an explicit empty‑string update', function () {
    const md = sha256.create();
    md.update('');                // explicit empty update
    md.update('abc');             // then a real payload
    const got = forgeBufferToHex(md.digest());
    const expected = referenceHash('abc');
    assert.strictEqual(got, expected);
  });

  /* ---------------------------------------------------------------------- *
   * 8. Invalid input – ensure type errors are thrown for unsupported arguments
   * ---------------------------------------------------------------------- */
  it('should throw when update is called with undefined', function () {
    const md = sha256.create();
    assert.throws(() => {
      md.update(undefined);
    }, /TypeError|undefined/);
  });

  it('should throw when update is called with a non‑string/Buffer object', function () {
    const md = sha256.create();
    assert.throws(() => {
      md.update({foo: 'bar'});
    }, /TypeError|object/);
  });

});
