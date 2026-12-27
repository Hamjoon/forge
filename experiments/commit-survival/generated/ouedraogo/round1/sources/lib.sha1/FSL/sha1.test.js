const assert = require('assert');
const crypto = require('crypto');               // for reference vectors
const forge = require('node-forge');             // needed for util helpers
const sha1 = require('node-forge/lib/sha1');    // the module under test

/**
 * Helper: returns the SHA‑1 hex string computed by Node's built‑in crypto.
 * Used to generate reference values for UTF‑8 strings.
 */
function nodeSha1Hex(input, encoding = 'utf8') {
  return crypto.createHash('sha1').update(input, encoding).digest('hex');
}

/**
 * Helper: converts a forge byte buffer to a hex string.
 */
function bufferToHex(buf) {
  // forge's ByteStringBuffer implements toHex()
  return buf.toHex();
}

describe('node-forge SHA‑1 implementation', function () {
  // -------------------------------------------------------------------------
  // 1. Known test vectors (RFC 3174)
  // -------------------------------------------------------------------------
  const vectors = [
    {msg: '',               hex: 'da39a3ee5e6b4b0d3255bfef95601890afd80709'},
    {msg: 'abc',            hex: 'a9993e364706816aba3e25717850c26c9cd0d89d'},
    {
      msg: 'The quick brown fox jumps over the lazy dog',
      hex: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12'
    },
    {
      msg: 'The quick brown fox jumps over the lazy cog',
      hex: 'de9f2c7fd25e1b3afad3e85a0bd17d9b100db4b3'
    }
  ];

  vectors.forEach(({msg, hex}) => {
    it(`produces correct hash for "${msg}"`, function () {
      const md = sha1.create();
      md.update(msg);
      const resultHex = bufferToHex(md.digest());
      assert.strictEqual(resultHex, hex);
    });
  });

  // -------------------------------------------------------------------------
  // 2. Incremental update – same result as a single update
  // -------------------------------------------------------------------------
  it('produces identical hash when updated incrementally', function () {
    const full = 'The quick brown fox jumps over the lazy dog';
    // single‑shot
    const single = sha1.create();
    single.update(full);
    const singleHex = bufferToHex(single.digest());

    // incremental (split into three parts)
    const inc = sha1.create();
    inc.update('The quick ');
    inc.update('brown fox jumps ');
    inc.update('over the lazy dog');
    const incHex = bufferToHex(inc.digest());

    assert.strictEqual(incHex, singleHex);
  });

  // -------------------------------------------------------------------------
  // 3. UTF‑8 encoding support
  // -------------------------------------------------------------------------
  it('handles UTF‑8 encoded input correctly', function () {
    const unicodeStr = '✓ à la mode 🚀';
    const md = sha1.create();
    // use the explicit 'utf8' encoding flag
    md.update(unicodeStr, 'utf8');
    const forgeHex = bufferToHex(md.digest());

    const nodeHex = nodeSha1Hex(unicodeStr, 'utf8');
    assert.strictEqual(forgeHex, nodeHex);
  });

  // -------------------------------------------------------------------------
  // 4. start() resets the internal state
  // -------------------------------------------------------------------------
  it('start() clears previous state and produces fresh hash', function () {
    const md = sha1.create();
    md.update('some data');
    const firstDigest = bufferToHex(md.digest());

    // reset
    md.start();
    // after reset, hashing an empty string should give the empty‑string vector
    const emptyDigest = bufferToHex(md.digest());
    assert.strictEqual(emptyDigest, 'da39a3ee5e6b4b0d3255bfef95601890afd80709');

    // ensure that after reset the previous digest is not reused
    assert.notStrictEqual(firstDigest, emptyDigest);
  });

  // -------------------------------------------------------------------------
  // 5. Digest length and type checks
  // -------------------------------------------------------------------------
  it('digest() returns a 20‑byte buffer', function () {
    const md = sha1.create();
    md.update('any message');
    const out = md.digest();
    // forge buffers expose length()
    assert.strictEqual(out.length(), 20);
    // also verify that toHex() yields a 40‑character hex string
    assert.strictEqual(bufferToHex(out).length, 40);
  });

  // -------------------------------------------------------------------------
  // 6. Message length bookkeeping – ensure messageLength updates correctly
  // -------------------------------------------------------------------------
  it('updates internal messageLength correctly for multiple updates', function () {
    const md = sha1.create();
    md.update('12345');          // 5 bytes
    assert.strictEqual(md.messageLength, 5);
    md.update('67890abcde');     // +10 bytes
    assert.strictEqual(md.messageLength, 15);
    // Force a large update (1 MiB) and verify the count
    const oneMiB = Buffer.alloc(1024 * 1024, 'a'); // 1 MiB of 'a'
    md.update(oneMiB);
    assert.strictEqual(md.messageLength, 15 + 1024 * 1024);
  });

  // -------------------------------------------------------------------------
  // 7. Verify that calling digest() does not corrupt the internal state
  // -------------------------------------------------------------------------
  it('allows further updates after digest()', function () {
    const md = sha1.create();
    md.update('first part');
    const firstDigest = bufferToHex(md.digest());

    // continue with more data
    md.update('second part');
    const secondDigest = bufferToHex(md.digest());

    // Compute the same two‑step hash using a fresh instance for comparison
    const reference = sha1.create();
    reference.update('first partsecond part');
    const referenceHex = bufferToHex(reference.digest());

    assert.strictEqual(secondDigest, referenceHex);
    // The first digest must remain unchanged
    assert.strictEqual(firstDigest, nodeSha1Hex('first part'));
  });
});
