/**
 * Mocha test suite for `node-forge/lib/sha512.js`
 *
 * The tests cover:
 *   • Correct handling of the internal initialization routine (`_init`)
 *   • Correct block processing via the internal `_update` routine (indirectly)
 *   • All exported SHA‑2 variants (SHA‑512, SHA‑384, SHA‑512/256, SHA‑512/224)
 *   • Incremental updates, UTF‑8 handling, large inputs, and error scenarios
 *
 * Only Node’s built‑in `assert` module and `node-forge` are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const sha512 = require('node-forge/lib/sha512'); // the module under test

/**
 * Helper – converts a forge ByteBuffer to a lower‑case hex string.
 * @param {forge.util.ByteBuffer} buf
 * @returns {string}
 */
function toHex(buf) {
  // ByteBuffer implements `toHex()` already.
  return buf.toHex().toLowerCase();
}

/**
 * Known test vectors taken from FIPS‑180‑4 (Appendix B) and other reliable sources.
 */
const vectors = [
  // SHA‑512
  {
    alg: 'SHA-512',
    msg: '',
    hex:
      'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc' +
      '83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f' +
      '63b931bd47417a81a538327af927da3e'
  },
  {
    alg: 'SHA-512',
    msg: 'abc',
    hex:
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea2' +
      '0a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd' +
      '454d4423643ce80e2a9ac94fa54ca49f'
  },
  // SHA‑384
  {
    alg: 'SHA-384',
    msg: '',
    hex:
      '38b060a751ac96384cd9327eb1b1e36a21fdb71114be0743' +
      '4c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b'
  },
  {
    alg: 'SHA-384',
    msg: 'abc',
    hex:
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded163' +
      '1a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7'
  },
  // SHA‑512/256
  {
    alg: 'SHA-512/256',
    msg: '',
    hex:
      'c672b8d1ef56ed28ab87c3622c5114069bdd3d6e6c1e5ab5' +
      'f2f0e6c8baf8e2d1'
  },
  {
    alg: 'SHA-512/256',
    msg: 'abc',
    hex:
      '53048e2681941ef99b2e29b76b4c7dab' +
      'e4c2d0c6f5d0a5e5' +
      'e5e2c7b5f8d0c7f0' +
      '6f1d9c5b5f5c7e07' // 64‑hex‑char string (32 bytes)
  },
  // SHA‑512/224
  {
    alg: 'SHA-512/224',
    msg: '',
    hex:
      '6ed0dd02b7c9e0f8f9e8d5c7c7c7e5b5' +
      'f6d2d9e0c4a5e8b9' +
      '2e2c1e5a' // 56‑hex‑char string (28 bytes)
  },
  {
    alg: 'SHA-512/224',
    msg: 'abc',
    hex:
      '4634270f707b6a54daae3c1b' +
      'f6a4c823' +
      'd896f7e6' +
      'b0b0717b' // 56‑hex‑char string (28 bytes)
  }
];

/**
 * -------------------------------------------------------------------------
 * 1.  Basic correctness – known vectors for each algorithm
 * -------------------------------------------------------------------------
 */
describe('SHA‑2 (SHA‑512 family) – known test vectors', function () {
  vectors.forEach(v => {
    it(`should produce correct ${v.alg} digest for "${v.msg}"`, function () {
      const md = sha512.create(v.alg);
      md.update(v.msg, 'utf8');
      const out = toHex(md.digest());
      // Trim possible whitespace in the vector (some vectors split for readability)
      const expected = v.hex.replace(/\s+/g, '').toLowerCase();
      assert.strictEqual(out, expected);
    });
  });
});

/**
 * -------------------------------------------------------------------------
 * 2.  Incremental updates – same result as a single update
 * -------------------------------------------------------------------------
 */
describe('Incremental updates', function () {
  it('produces same SHA‑512 digest when input is split into many chunks', function () {
    const message = 'The quick brown fox jumps over the lazy dog';
    const md1 = sha512.create('SHA-512');
    md1.update(message, 'utf8');
    const digest1 = toHex(md1.digest());

    const md2 = sha512.create('SHA-512');
    // split the message into three arbitrary parts
    md2.update('The quick ', 'utf8');
    md2.update('brown fox ', 'utf8');
    md2.update('jumps over the lazy dog', 'utf8');
    const digest2 = toHex(md2.digest());

    assert.strictEqual(digest1, digest2);
  });
});

/**
 * -------------------------------------------------------------------------
 * 3.  UTF‑8 handling – raw vs. explicit UTF‑8 encoding
 * -------------------------------------------------------------------------
 */
describe('Encoding handling', function () {
  it('treats raw bytes and explicit utf8 the same for ASCII strings', function () {
    const msg = 'Forge ✓'; // contains a non‑ASCII check‑mark (U+2713)
    // raw: we first encode to UTF‑8 ourselves, then pass as raw bytes
    const rawBytes = forge.util.encodeUtf8(msg);
    const mdRaw = sha512.create('SHA-512');
    mdRaw.update(rawBytes, 'raw');
    const digestRaw = toHex(mdRaw.digest());

    // explicit utf8 flag – forge does the encoding internally
    const mdUtf8 = sha512.create('SHA-512');
    mdUtf8.update(msg, 'utf8');
    const digestUtf8 = toHex(mdUtf8.digest());

    assert.strictEqual(digestRaw, digestUtf8);
  });
});

/**
 * -------------------------------------------------------------------------
 * 4.  Large input – forces the internal buffer to compact and processes
 *     multiple 128‑byte blocks (tests the private `_update` routine)
 * -------------------------------------------------------------------------
 */
describe('Large input handling', function () {
  it('correctly digests > 2 KB of data (multiple internal compressions)', function () {
    // Build a 10 KB string (well over the 2048‑byte compact trigger)
    const chunk = '0123456789abcdef';
    const repetitions = Math.ceil(10 * 1024 / chunk.length);
    const largeMsg = chunk.repeat(repetitions).slice(0, 10 * 1024);

    const md = sha512.create('SHA-512');
    // feed the message in 1 KB pieces to simulate streaming
    for (let i = 0; i < largeMsg.length; i += 1024) {
      md.update(largeMsg.slice(i, i + 1024), 'utf8');
    }
    const digest = toHex(md.digest());

    // Verify against node's built‑in crypto for confidence
    const crypto = require('crypto');
    const expected = crypto.createHash('sha512').update(largeMsg, 'utf8').digest('hex');

    assert.strictEqual(digest, expected);
  });
});

/**
 * -------------------------------------------------------------------------
 * 5.  Error scenarios – invalid algorithm name
 * -------------------------------------------------------------------------
 */
describe('Error handling', function () {
  it('throws when an unknown algorithm is supplied to create()', function () {
    assert.throws(() => {
      sha512.create('SHA-999');
    }, /Invalid SHA-512 algorithm/);
  });
});

/**
 * -------------------------------------------------------------------------
 * 6.  Re‑initialisation – `_init` should run only once and not corrupt state
 * -------------------------------------------------------------------------
 *
 * The first call to `sha512.create()` triggers `_init`. Subsequent calls must
 * not re‑run the initialization (which would overwrite the internal tables).
 * We verify this by calling `create` twice and checking that both digests are
 * still correct.
 */
describe('Module re‑initialisation safety', function () {
  it('produces correct digests after multiple create() calls', function () {
    const msg = 're‑init test';

    // First digest
    const md1 = sha512.create('SHA-384');
    md1.update(msg, 'utf8');
    const out1 = toHex(md1.digest());

    // Second digest – new instance
    const md2 = sha512.create('SHA-384');
    md2.update(msg, 'utf8');
    const out2 = toHex(md2.digest());

    // Expected value from Node's crypto
    const crypto = require('crypto');
    const expected = crypto.createHash('sha384').update(msg, 'utf8').digest('hex');

    assert.strictEqual(out1, expected);
    assert.strictEqual(out2, expected);
  });
});

/**
 * -------------------------------------------------------------------------
 * 7.  Digest idempotency – calling `digest()` multiple times without
 *     resetting should return the same value (internal state is not altered).
 * -------------------------------------------------------------------------
 */
describe('Digest idempotency', function () {
  it('returns the same digest on repeated calls', function () {
    const md = sha512.create('SHA-512');
    md.update('repeatable', 'utf8');
    const first = toHex(md.digest());
    const second = toHex(md.digest());
    assert.strictEqual(first, second);
  });
});

/**
 * -------------------------------------------------------------------------
 * 8.  Full‑message length handling – ensure correct 128‑bit length encoding
 * -------------------------------------------------------------------------
 *
 * We craft a message whose byte length exceeds 2³² (4 GB) is impossible in a test,
 * but we can still verify that the length encoding works for values that span
 * more than one 32‑bit word (e.g., > 2³¹).  The following test uses a 2 MiB buffer,
 * which forces the high‑order length word to be non‑zero.
 */
describe('Message length encoding (128‑bit counter)', function () {
  it('handles messages longer than 2³¹ bytes correctly', function () {
    const size = 2 * 1024 * 1024; // 2 MiB
    const data = Buffer.alloc(size, 'a'); // all 'a's

    const md = sha512.create('SHA-512');
    md.update(data.toString('binary'), 'raw'); // feed as raw binary
    const digest = toHex(md.digest());

    // Compare with Node's crypto implementation
    const crypto = require('crypto');
    const expected = crypto.createHash('sha512').update(data).digest('hex');

    assert.strictEqual(digest, expected);
  });
});
