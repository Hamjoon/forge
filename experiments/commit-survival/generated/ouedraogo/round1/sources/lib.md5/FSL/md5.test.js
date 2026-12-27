const assert = require('assert');
const crypto = require('crypto');               // Node built‑in, used for reference hashes
const forge = require('node-forge');            // Forge provides util functions
const md5 = require('node-forge/lib/md5');       // The module under test

/**
 * Helper: convert a Forge ByteBuffer (or raw string) to a hex string.
 */
function toHex(buf) {
  // `buf` is a Forge ByteBuffer returned by `md5.digest()`
  // `buf.getBytes()` returns a binary string; `bytesToHex` converts it.
  return forge.util.bytesToHex(buf.getBytes());
}

/**
 * Helper: compute the MD5 of a string using Node's crypto module.
 * Allows us to have an authoritative reference for any input.
 *
 * @param {string} data   – the message
 * @param {string} [enc] – encoding passed to crypto (defaults to 'utf8')
 * @returns {string}      – hex representation of the MD5 digest
 */
function referenceMD5(data, enc = 'utf8') {
  return crypto.createHash('md5').update(data, enc).digest('hex');
}

describe('node-forge md5 implementation', function () {
  // -------------------------------------------------------------------------
  // Basic object shape checks
  // -------------------------------------------------------------------------
  it('creates a digest object with the correct public properties', function () {
    const md = md5.create();
    assert.strictEqual(md.algorithm, 'md5');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 16);
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
  });

  // -------------------------------------------------------------------------
  // Empty string – the canonical test vector
  // -------------------------------------------------------------------------
  it('hashes the empty string correctly', function () {
    const md = md5.create().update('');
    const digestHex = toHex(md.digest());
    assert.strictEqual(digestHex, 'd41d8cd98f00b204e9800998ecf8427e');
  });

  // -------------------------------------------------------------------------
  // Known test vectors from RFC 1321
  // -------------------------------------------------------------------------
  const vectors = [
    {msg: 'a',                expected: '0cc175b9c0f1b6a831c399e269772661'},
    {msg: 'abc',              expected: '900150983cd24fb0d6963f7d28e17f72'},
    {msg: 'message digest',   expected: 'f96b697d7cb7938d525a2f31aaf161d0'},
    {msg: 'abcdefghijklmnopqrstuvwxyz', expected: 'c3fcd3d76192e4007dfb496cca67e13b'},
    {msg: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
     expected: 'd174ab98d277d9f5a5611c2c9f419d9f'},
    {msg: '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
     expected: '57edf4a22be3c955ac49da2e2107b67a'}
  ];

  vectors.forEach(({msg, expected}) => {
    it(`matches RFC 1321 vector for "${msg}"`, function () {
      const md = md5.create().update(msg);
      const digestHex = toHex(md.digest());
      assert.strictEqual(digestHex, expected);
    });
  });

  // -------------------------------------------------------------------------
  // UTF‑8 handling (the `encoding` argument)
  // -------------------------------------------------------------------------
  it('hashes UTF‑8 strings when encoding is set to "utf8"', function () {
    // The string contains a mix of ASCII and non‑ASCII characters.
    const msg = 'π ≈ 3.14159 – 漢字';
    const md = md5.create().update(msg, 'utf8');
    const digestHex = toHex(md.digest());

    // Reference using Node's crypto (which also expects UTF‑8 by default)
    const expected = referenceMD5(msg, 'utf8');
    assert.strictEqual(digestHex, expected);
  });

  // -------------------------------------------------------------------------
  // Incremental updates – the same result as a single update
  // -------------------------------------------------------------------------
  it('produces the same hash when data is supplied in chunks', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const expected = referenceMD5(msg, 'utf8');

    const md = md5.create();
    // Split the message into three arbitrary chunks
    md.update(msg.slice(0, 10), 'utf8')
      .update(msg.slice(10, 25), 'utf8')
      .update(msg.slice(25), 'utf8');

    const digestHex = toHex(md.digest());
    assert.strictEqual(digestHex, expected);
  });

  // -------------------------------------------------------------------------
  // start() resets the internal state
  // -------------------------------------------------------------------------
  it('resets the digest object when start() is called', function () {
    const md = md5.create();
    md.update('first part', 'utf8');
    md.start();                     // reset
    md.update('', 'utf8');           // empty message after reset
    const digestHex = toHex(md.digest());

    // Empty string hash again
    assert.strictEqual(digestHex, referenceMD5(''));
  });

  // -------------------------------------------------------------------------
  // Padding edge case – message length exactly 56 bytes (one block after padding)
  // -------------------------------------------------------------------------
  it('handles a message that is exactly 56 bytes long (requires a full extra block)', function () {
    const msg = 'a'.repeat(56);               // 56 ASCII characters = 56 bytes
    const expected = referenceMD5(msg, 'utf8');

    const md = md5.create().update(msg, 'utf8');
    const digestHex = toHex(md.digest());
    assert.strictEqual(digestHex, expected);
  });

  // -------------------------------------------------------------------------
  // Large message – triggers internal buffer compaction ( > 2 KB )
  // -------------------------------------------------------------------------
  it('correctly hashes a message larger than 2 KB (buffer compaction path)', function () {
    const msg = 'b'.repeat(3000);             // 3 KB of data
    const expected = referenceMD5(msg, 'utf8');

    const md = md5.create().update(msg, 'utf8');
    const digestHex = toHex(md.digest());
    assert.strictEqual(digestHex, expected);
  });

  // -------------------------------------------------------------------------
  // Verify that the internal constants are initialized only once
  // (indirectly – calling create() twice must not throw or produce different results)
  // -------------------------------------------------------------------------
  it('initializes internal tables only once and reuses them', function () {
    // First instance
    const md1 = md5.create().update('first', 'utf8');
    const hash1 = toHex(md1.digest());

    // Second instance – after the first has already caused _init()
    const md2 = md5.create().update('first', 'utf8');
    const hash2 = toHex(md2.digest());

    assert.strictEqual(hash1, hash2);
  });

  // -------------------------------------------------------------------------
  // Direct test of the low‑level _update() via a crafted buffer
  // (accessed through the public `md5.create().digest()` path)
  // -------------------------------------------------------------------------
  it('processes a single 64‑byte block correctly (internal _update verification)', function () {
    // Build a 64‑byte message that is not a multiple of 56, so padding will be added.
    const block = 'c'.repeat(64);
    const expected = referenceMD5(block, 'utf8');

    const md = md5.create().update(block, 'utf8');
    const digestHex = toHex(md.digest());
    assert.strictEqual(digestHex, expected);
  });
});
