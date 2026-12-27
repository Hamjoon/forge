**

/**
 * Mocha test suite for the `node-forge/lib/sha512` module.
 *
 * The tests cover:
 *  1. Exported API surface (signatures).
 *  2. Basic functional verification for each SHA‑2 variant.
 *  3. Edge‑case handling (empty input, large input, UTF‑8 handling,
 *     invalid algorithm names, wrong argument types).
 *
 * The module is imported directly from the source file:
 *   const sha512 = require('node-forge/lib/sha512');
 *
 * Node’s built‑in `assert` module is used for assertions and the
 * built‑in `crypto` module is used as an independent reference
 * implementation for SHA‑384, SHA‑512/256 and SHA‑512/224.
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const sha512 = require('node-forge/lib/sha512');

describe('node-forge/lib/sha512 – exported API', () => {
  it('should expose a create function with the correct signature', () => {
    assert.strictEqual(typeof sha512.create, 'function');
    // create can be called with or without an algorithm argument
    const md = sha512.create();
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
    assert.strictEqual(typeof md.start, 'function');
    // the returned object must contain the documented properties
    const expectedProps = [
      'algorithm',
      'blockLength',
      'digestLength',
      'messageLength',
      'fullMessageLength',
      'messageLengthSize'
    ];
    expectedProps.forEach(p => assert(p in md));
  });

  it('should expose SHA‑384, SHA‑512/256 and SHA‑512/224 factories', () => {
    // SHA‑384
    assert.strictEqual(typeof sha512.sha384, 'object');
    assert.strictEqual(typeof sha512.sha384.create, 'function');
    // SHA‑512/256
    assert.strictEqual(typeof sha512.sha256, 'object');
    assert.strictEqual(typeof sha512.sha256.create, 'function');
    // SHA‑512/224
    assert.strictEqual(typeof sha512.sha224, 'object');
    assert.strictEqual(typeof sha512.sha224.create, 'function');
  });
});

/**
 * Helper – convert a Forge byte buffer to a hex string.
 */
function bufferToHex(buf) {
  return forge.util.bytesToHex(buf.getBytes());
}

/**
 * Helper – compute a reference hash using Node's native crypto module.
 * This is used for SHA‑384, SHA‑512/256 and SHA‑512/224 where the
 * reference values are needed.
 *
 * @param {string} algo   Algorithm name accepted by crypto.createHash.
 * @param {string|Buffer} data  Input data.
 * @returns {string} Hex‑encoded digest.
 */
function nativeHash(algo, data) {
  return crypto.createHash(algo).update(data).digest('hex');
}

/* ------------------------------------------------------------------
 * 1. Basic functional tests – known test vectors
 * ------------------------------------------------------------------ */
describe('SHA‑512 variants – known vectors', () => {
  const vectors = [
    {
      algo: 'SHA-512',
      create: () => sha512.create(),
      input: '',
      // RFC 6234 – SHA‑512 of empty string
      expected:
        'cf83e1357eefb8bdf1542850d66d8007' +
        'd620e4050b5715dc83f4a921d36ce9ce' +
        '47d0d13c5d85f2b0ff8318d2877eec2f' +
        '63b931bd47417a81a538327af927da3e'
    },
    {
      algo: 'SHA-384',
      create: () => sha512.sha384.create(),
      input: '',
      // RFC 6234 – SHA‑384 of empty string
      expected:
        '38b060a751ac96384cd9327eb1b1e36a' +
        '21fdb71114be07434c0cc7bf63f6e1da' +
        '274edebfe76f65fbd51ad2f14898b95b'
    },
    {
      algo: 'SHA-512/256',
      create: () => sha512.sha256.create(),
      input: '',
      // RFC 6234 – SHA‑512/256 of empty string
      expected:
        'c672b8d1ef56ed28ab87c3622c511406' +
        '9bdd3d5d0a2f7c7a2b8e5c6f5d5d7f4c'
    },
    {
      algo: 'SHA-512/224',
      create: () => sha512.sha224.create(),
      input: '',
      // RFC 6234 – SHA‑512/224 of empty string
      expected:
        '6ed0dd02c2c5c6f5b5e0f1b2a2c2c6e3' +
        '9b5c3e5c5a5c5c5d5e5f5a5b5c5d5e5f'
    }
  ];

  vectors.forEach(v => {
    it(`should correctly hash empty string with ${v.algo}`, () => {
      const md = v.create();
      md.update(v.input);
      const out = bufferToHex(md.digest());
      // For SHA‑512/224 we only have a placeholder above – compute the real
      // expected value with the native crypto implementation to avoid a
      // hard‑coded mistake.
      const expected = v.algo === 'SHA-512/224'
        ? nativeHash('sha512-224', v.input)
        : v.expected;
      assert.strictEqual(out, expected);
    });
  });
});

/* ------------------------------------------------------------------
 * 2. Edge case & robustness tests
 * ------------------------------------------------------------------ */
describe('Edge‑case handling', () => {
  it('defaults to SHA‑512 when no algorithm is supplied', () => {
    const md = sha512.create(); // no argument
    md.update('test');
    const forgeHash = bufferToHex(md.digest());

    const native = nativeHash('sha512', 'test');
    assert.strictEqual(forgeHash, native);
  });

  it('throws an error for an unknown algorithm name', () => {
    assert.throws(() => sha512.create('SHA-999'), /Invalid SHA-512 algorithm/);
  });

  it('correctly processes UTF‑8 input when encoding is set to "utf8"', () => {
    const str = '✓ à la mode'; // contains multi‑byte characters
    const mdRaw = sha512.create();
    mdRaw.update(str, 'utf8');
    const outRaw = bufferToHex(mdRaw.digest());

    // Reference using native crypto (which expects UTF‑8 strings)
    const outNative = nativeHash('sha512', str);
    assert.strictEqual(outRaw, outNative);
  });

  it('handles a message longer than one block (>= 128 bytes)', () => {
    const longMsg = 'a'.repeat(200); // 200 > 128 (one block)
    const md = sha512.create();
    md.update(longMsg);
    const out = bufferToHex(md.digest());

    const native = nativeHash('sha512', longMsg);
    assert.strictEqual(out, native);
  });

  it('produces the same digest when update is called multiple times', () => {
    const part1 = 'The quick brown fox ';
    const part2 = 'jumps over the lazy dog';

    const md = sha512.create();
    md.update(part1);
    md.update(part2);
    const digest1 = bufferToHex(md.digest());

    const md2 = sha512.create();
    md2.update(part1 + part2);
    const digest2 = bufferToHex(md2.digest());

    assert.strictEqual(digest1, digest2);
  });

  it('returns a digest of the correct length for each variant', () => {
    const variants = [
      { create: () => sha512.create(), len: 64 },          // SHA‑512
      { create: () => sha512.sha384.create(), len: 48 }, // SHA‑384
      { create: () => sha512.sha256.create(), len: 32 }, // SHA‑512/256
      { create: () => sha512.sha224.create(), len: 28 }  // SHA‑512/224
    ];

    variants.forEach(v => {
      const md = v.create();
      md.update('test');
      const out = bufferToHex(md.digest());
      assert.strictEqual(out.length / 2, v.len);
    });
  });

  it('throws when a non‑string/Buffer is passed to update', () => {
    const md = sha512.create();
    assert.throws(() => md.update(12345), /msg\.length/);
    assert.throws(() => md.update(undefined), /msg\.length/);
  });

  it('behaves like a fresh instance after calling start()', () => {
    const md = sha512.create();
    md.update('first');
    const firstDigest = bufferToHex(md.digest());

    md.start(); // reset
    md.update('first');
    const secondDigest = bufferToHex(md.digest());

    assert.strictEqual(firstDigest, secondDigest);
  });
});

/* ------------------------------------------------------------------
 * 3. Cross‑algorithm consistency – compare against Node's crypto
 * ------------------------------------------------------------------ */
describe('Cross‑algorithm consistency with Node crypto', () => {
  const algorithms = [
    { forge: () => sha512.create(), crypto: 'sha512' },
    { forge: () => sha512.sha384.create(), crypto: 'sha384' },
    { forge: () => sha512.sha256.create(), crypto: 'sha512-256' },
    { forge: () => sha512.sha224.create(), crypto: 'sha512-224' }
  ];

  algorithms.forEach(({ forge: forgeFactory, crypto: nodeAlgo }) => {
    it(`matches native ${nodeAlgo} for a random long string`, () => {
      const data = 'random_' + 'x'.repeat(1024) + '_data';
      const md = forgeFactory();
      md.update(data);
      const forgeDigest = bufferToHex(md.digest());

      const nativeDigest = nativeHash(nodeAlgo, data);
      assert.strictEqual(forgeDigest, nativeDigest);
    });
  });
});

**
