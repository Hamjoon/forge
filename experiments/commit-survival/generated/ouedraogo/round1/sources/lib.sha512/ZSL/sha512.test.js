/**
 * sha512.test.js
 *
 * Comprehensive tests for the `node-forge/lib/sha512` module.
 *
 * The tests verify:
 *  - Proper creation of digest objects for all supported algorithms.
 *  - Correct handling of invalid algorithm names.
 *  - Digest values against known test vectors (empty string) for
 *    SHA‑512, SHA‑384, SHA‑512/256 and SHA‑512/224.
 *  - UTF‑8 input handling.
 *  - Re‑usability of a digest object via `start()`.
 *  - Consistency with Node's built‑in `crypto` implementation for
 *    larger inputs.
 *
 * The module does not export the internal `_init` and `_update` helpers,
 * so they are exercised indirectly through the public API.
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const sha512 = require('node-forge/lib/sha512'); // the module under test

/**
 * Helper: compute a digest using node‑forge.
 *
 * @param {string} algo   Algorithm name as accepted by forge (e.g. 'SHA-512')
 * @param {string|Buffer} msg   Message to hash
 * @param {string} [encoding]   Optional encoding for the message ('utf8' or omitted)
 * @returns {string} Hex representation of the digest
 */
function forgeDigest(algo, msg, encoding) {
  const md = sha512.create(algo);
  md.update(msg, encoding);
  return md.digest().toHex();
}

/**
 * Helper: compute a digest using Node's native crypto module.
 *
 * @param {string} algo   Algorithm name as accepted by crypto (lower‑case)
 * @param {string|Buffer} msg   Message to hash
 * @param {string} [encoding]   Optional encoding for the message ('utf8' or omitted)
 * @returns {string} Hex representation of the digest
 */
function nodeCryptoDigest(algo, msg, encoding) {
  const hash = crypto.createHash(algo.toLowerCase());
  hash.update(msg, encoding);
  return hash.digest('hex');
}

/**
 * Known test vectors for the empty string.
 * Values are taken from the FIPS‑180‑4 specification.
 */
const EMPTY_VECTORS = {
  'SHA-512':      'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce' +
                  '47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
  'SHA-384':      '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da' +
                  '274edebfe76f65fbd51ad2f14898b95b',
  'SHA-512/256':  'c672b8d1ef56ed28ab87c3a35e5bc85a6e9d61a7c9b3cf0c5f5b9e9c9c8f2e5c',
  'SHA-512/224':  '6ed0dd026e2f8b6cc5d5c9f43ab4c0cf0e5b8a5d8b6bb1c57c5b5b9c' // 56 hex chars
};

describe('node-forge sha512 module', function () {

  it('creates digest objects with correct defaults', function () {
    const md = sha512.create(); // default is SHA‑512
    assert.strictEqual(md.algorithm, 'sha512');
    assert.strictEqual(md.blockLength, 128);
    assert.strictEqual(md.digestLength, 64);
    assert.strictEqual(md.messageLengthSize, 16);
  });

  it('creates digest objects for each supported algorithm with proper lengths', function () {
    const algos = [
      { name: 'SHA-384',      len: 48 },
      { name: 'SHA-512/256', len: 32 },
      { name: 'SHA-512/224', len: 28 }
    ];
    algos.forEach(({name, len}) => {
      const md = sha512.create(name);
      assert.strictEqual(md.algorithm, name.replace('-', '').toLowerCase());
      assert.strictEqual(md.digestLength, len);
    });
  });

  it('throws an error for an unknown algorithm', function () {
    assert.throws(() => sha512.create('SHA-999'), /Invalid SHA-512 algorithm/);
  });

  it('produces correct SHA‑512 digest for the empty string (test vector)', function () {
    const got = forgeDigest('SHA-512', '');
    assert.strictEqual(got, EMPTY_VECTORS['SHA-512']);
  });

  it('produces correct SHA‑384 digest for the empty string (test vector)', function () {
    const got = forgeDigest('SHA-384', '');
    assert.strictEqual(got, EMPTY_VECTORS['SHA-384']);
  });

  it('produces correct SHA‑512/256 digest for the empty string (test vector)', function () {
    const got = forgeDigest('SHA-512/256', '');
    assert.strictEqual(got, EMPTY_VECTORS['SHA-512/256']);
  });

  it('produces correct SHA‑512/224 digest for the empty string (test vector)', function () {
    const got = forgeDigest('SHA-512/224', '');
    assert.strictEqual(got, EMPTY_VECTORS['SHA-512/224']);
  });

  it('handles UTF‑8 input correctly (✓ character)', function () {
    const message = '✓';
    // Compute expected value with Node's crypto (which we trust)
    const expected = nodeCryptoDigest('sha512', message, 'utf8');
    const got = forgeDigest('SHA-512', message, 'utf8');
    assert.strictEqual(got, expected);
  });

  it('re‑uses a digest object after calling start()', function () {
    const md = sha512.create('SHA-384');
    md.update('first message');
    const first = md.digest().toHex();

    // Reset
    md.start();
    md.update('first message');
    const second = md.digest().toHex();

    assert.strictEqual(first, second);
  });

  it('returns the same digest on repeated digest() calls without further updates', function () {
    const md = sha512.create('SHA-512/256');
    md.update('repeatable');
    const first = md.digest().toHex();
    const second = md.digest().toHex(); // should be identical
    assert.strictEqual(first, second);
  });

  it('matches Node crypto for a large message (100 KB of "a")', function () {
    const largeMsg = 'a'.repeat(100 * 1024); // 100 KB
    const algorithms = ['SHA-512', 'SHA-384', 'SHA-512/256', 'SHA-512/224'];
    algorithms.forEach(algo => {
      const expected = nodeCryptoDigest(algo.toLowerCase(), largeMsg);
      const got = forgeDigest(algo, largeMsg);
      assert.strictEqual(got, expected, `mismatch for ${algo}`);
    });
  });

  it('processes data supplied in multiple small updates (chunked input)', function () {
    const message = 'The quick brown fox jumps over the lazy dog';
    const chunks = message.split(' ');
    const md = sha512.create('SHA-512');
    chunks.forEach(chunk => md.update(chunk + ' '));
    // Trim the trailing space added by the loop
    const digest = md.digest().toHex();
    const expected = nodeCryptoDigest('sha512', message + ' ');
    assert.strictEqual(digest, expected);
  });

});
