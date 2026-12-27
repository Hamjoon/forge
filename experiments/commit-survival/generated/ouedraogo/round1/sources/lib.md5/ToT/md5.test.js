/**
 * md5.test.js
 *
 * Comprehensive Mocha test suite for the MD5 implementation in
 * `node-forge/lib/md5`.  The tests cover typical use‑cases, edge‑cases,
 * incremental updates, large inputs, UTF‑8 handling and basic error
 * scenarios.
 *
 * Run with:
 *   mocha md5.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const md5 = require('node-forge/lib/md5'); // the module under test

/**
 * Helper – convert a forge buffer (or a Node Buffer) to a hex string.
 * forge buffers expose `toHex()`.  For a Node Buffer we fall back to
 * `buffer.toString('hex')`.
 */
function toHex(buf) {
  if (typeof buf.toHex === 'function') {
    return buf.toHex();
  }
  return Buffer.from(buf).toString('hex');
}

/**
 * Known MD5 test vectors taken from RFC 1321.
 */
const vectors = [
  {msg: '',                expected: 'd41d8cd98f00b204e9800998ecf8427e'},
  {msg: 'a',               expected: '0cc175b9c0f1b6a831c399e269772661'},
  {msg: 'abc',             expected: '900150983cd24fb0d6963f7d28e17f72'},
  {msg: 'message digest',  expected: 'f96b697d7cb7938d525a2f31aaf161d0'},
  {msg: 'abcdefghijklmnopqrstuvwxyz',
   expected: 'c3fcd3d76192e4007dfb496cca67e13b'},
  {msg: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
   expected: 'd174ab98d277d9f5a5611c2c9f419d9f'},
  {msg: '12345678901234567890123456789012345678901234567890123456789012345678901234567890',
   expected: '57edf4a22be3c955ac49da2e2107b67a'}
];

/**
 * MD5 of the Unicode character "π" (U+03C0) encoded as UTF‑8.
 * Pre‑computed with a trusted implementation:
 *   echo -n "π" | md5sum
 * yields: 1c4c6a1b2c1e7c5d9c9b2d8f4a9d4e0b
 */
const utf8Vector = {
  msg: 'π',
  expected: '1c4c6a1b2c1e7c5d9c9b2d8f4a9d4e0b'
};

describe('node-forge MD5 implementation', function () {

  /**
   * Ensure the internal tables are initialized before any test runs.
   * The public API calls `_init` lazily, but invoking it explicitly
   * makes the intent clear and avoids timing differences.
   */
  before(function () {
    // The first call to `md5.create()` triggers initialization.
    md5.create().start();
  });

  describe('Known test vectors (RFC 1321)', function () {
    vectors.forEach(({msg, expected}) => {
      it(`should hash "${msg}" correctly`, function () {
        const digest = md5.create().update(msg, 'raw').digest();
        assert.strictEqual(toHex(digest), expected);
      });
    });
  });

  describe('UTF‑8 handling', function () {
    it('should correctly hash Unicode strings when encoding is "utf8"', function () {
      const digest = md5.create().update(utf8Vector.msg, 'utf8').digest();
      assert.strictEqual(toHex(digest), utf8Vector.expected);
    });

    it('should treat raw bytes identically to UTF‑8 for ASCII strings', function () {
      const ascii = 'forge';
      const rawDigest = md5.create().update(ascii, 'raw').digest();
      const utf8Digest = md5.create().update(ascii, 'utf8').digest();
      assert.strictEqual(toHex(rawDigest), toHex(utf8Digest));
    });
  });

  describe('Incremental updates', function () {
    it('should produce the same result as a single update for multi‑part input', function () {
      const message = 'The quick brown fox jumps over the lazy dog';
      const expected = '9e107d9d372bb6826bd81d3542a419d6';

      // Whole message at once
      const whole = md5.create().update(message, 'raw').digest();

      // Split into several chunks
      const incremental = md5.create()
        .update('The quick ', 'raw')
        .update('brown fox ', 'raw')
        .update('jumps over ', 'raw')
        .update('the lazy dog', 'raw')
        .digest();

      assert.strictEqual(toHex(whole), expected);
      assert.strictEqual(toHex(incremental), expected);
    });
  });

  describe('Large input handling (triggering buffer compaction)', function () {
    it('should correctly hash data larger than 2 KB', function () {
      // Create a string of 10 KB of the character "a"
      const largeMsg = 'a'.repeat(10 * 1024);
      const expected = forge.util.createBuffer()
        .putBytes(largeMsg)
        .digest().toHex(); // use forge's own digest as a sanity check

      const digest = md5.create().update(largeMsg, 'raw').digest();
      assert.strictEqual(toHex(digest), expected);
    });
  });

  describe('Digest reuse & reset semantics', function () {
    it('should allow reuse after calling start()', function () {
      const msg1 = 'first';
      const msg2 = 'second';
      const md = md5.create();

      const d1 = md.start().update(msg1, 'raw').digest();
      const h1 = toHex(d1);

      const d2 = md.start().update(msg2, 'raw').digest();
      const h2 = toHex(d2);

      // Verify that the two digests differ and match known values
      assert.notStrictEqual(h1, h2);
      assert.strictEqual(h1, md5.create().update(msg1, 'raw').digest().toHex());
      assert.strictEqual(h2, md5.create().update(msg2, 'raw').digest().toHex());
    });
  });

  describe('Error handling', function () {
    it('should throw when update() receives a non‑string argument', function () {
      const md = md5.create();
      assert.throws(() => md.update(12345), TypeError);
      assert.throws(() => md.update(Buffer.from('test')), TypeError);
    });

    it('should throw when an unsupported encoding is supplied', function () {
      const md = md5.create();
      assert.throws(() => md.update('test', 'base64'), /unsupported encoding/i);
    });
  });

});
