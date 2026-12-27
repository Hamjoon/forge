/**
 * Mocha test suite for lib/hmac.js (node-forge)
 *
 * This file contains a set of comprehensive test cases covering:
 *  • Typical usage with SHA‑1 and SHA‑256
 *  • Different key representations (string, byte array, Buffer)
 *  • Edge cases (empty key/message, very long key)
 *  • Re‑using the previous key / digest objects
 *  • Error handling (unknown algorithm, misuse of the API)
 *
 * Run with:
 *   mocha hmac.test.js
 */

'use strict';

// built‑in modules
const assert = require('assert');

// node‑forge core and the HMAC implementation under test
const forge = require('node-forge');
const hmac = require('node-forge/lib/hmac'); // the module we are testing

// helper to convert a byte buffer (forge ByteString) to a hex string
function toHex(buf) {
  return forge.util.bytesToHex(buf);
}

/**
 * Known test vectors (RFC 2202 & RFC 4231)
 *
 * 1. SHA‑1, key = "key", data = "The quick brown fox jumps over the lazy dog"
 *    => de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9
 *
 * 2. SHA‑256, same key & data
 *    => f7bc83f430538424b13298e6aa6fb143ef4d59a149461c8c5f1d8f9d9e8a6a0c
 *
 * 3. SHA‑1, key = 20×0x0b, data = "Hi There"
 *    => b617318655057264e28bc0b6fb378c8ef146be00
 */
const vectors = {
  sha1: {
    keyStr: 'key',
    keyBytes: [0x6b, 0x65, 0x79], // "key"
    data: 'The quick brown fox jumps over the lazy dog',
    expectedHex: 'de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9'
  },
  sha256: {
    keyStr: 'key',
    data: 'The quick brown fox jumps over the lazy dog',
    expectedHex: 'f7bc83f430538424b13298e6aa6fb143ef4d59a149461c8c5f1d8f9d9e8a6a0c'
  },
  longKey: {
    // 20 bytes of 0x0b (as per RFC 2202)
    keyBytes: new Array(20).fill(0x0b),
    data: 'Hi There',
    expectedHex: 'b617318655057264e28bc0b6fb378c8ef146be00'
  }
};

describe('node-forge/lib/hmac', function () {

  /** --------------------------------------------------------------
   *  1. Typical usage with SHA‑1 (string key)
   * ------------------------------------------------------------ */
  it('should compute correct HMAC‑SHA1 with a string key', function () {
    const ctx = hmac.create();
    ctx.start('sha1', vectors.sha1.keyStr);
    ctx.update(vectors.sha1.data);
    const mac = ctx.getMac(); // returns a forge ByteStringBuffer
    assert.strictEqual(toHex(mac), vectors.sha1.expectedHex);
  });

  /** --------------------------------------------------------------
   *  2. Typical usage with SHA‑256 (string key)
   * ------------------------------------------------------------ */
  it('should compute correct HMAC‑SHA256 with a string key', function () {
    const ctx = hmac.create();
    ctx.start('sha256', vectors.sha256.keyStr);
    ctx.update(vectors.sha256.data);
    const mac = ctx.getMac();
    assert.strictEqual(toHex(mac), vectors.sha256.expectedHex);
  });

  /** --------------------------------------------------------------
   *  3. Key supplied as an array of bytes – should behave like a string key
   * ------------------------------------------------------------ */
  it('should accept a key given as an array of bytes', function () {
    const ctx = hmac.create();
    ctx.start('sha1', vectors.sha1.keyBytes);
    ctx.update(vectors.sha1.data);
    const mac = ctx.getMac();
    assert.strictEqual(toHex(mac), vectors.sha1.expectedHex);
  });

  /** --------------------------------------------------------------
   *  4. Very long key (longer than blocksize) – internal hashing of the key
   * ------------------------------------------------------------ */
  it('should hash a key longer than the block size before using it', function () {
    const ctx = hmac.create();
    // use the long key from RFC 2202 (20 bytes of 0x0b, which is shorter than blocksize,
    // but we also test a truly long key by repeating it 4 times)
    const longKey = Buffer.concat([
      Buffer.from(vectors.longKey.keyBytes),
      Buffer.from(vectors.longKey.keyBytes),
      Buffer.from(vectors.longKey.keyBytes),
      Buffer.from(vectors.longKey.keyBytes)
    ]); // 80 bytes > SHA‑1 block length (64)

    ctx.start('sha1', longKey);
    ctx.update(vectors.longKey.data);
    const mac = ctx.getMac();
    // The expected value is still the RFC 2202 one because the algorithm first hashes the key.
    assert.strictEqual(toHex(mac), vectors.longKey.expectedHex);
  });

  /** --------------------------------------------------------------
   *  5. Empty key and empty message – should still produce a valid MAC
   * ------------------------------------------------------------ */
  it('should handle empty key and empty message gracefully', function () {
    const ctx = hmac.create();
    ctx.start('sha1', '');
    // no update -> empty message
    const mac = ctx.getMac();
    // Compute expected value using forge directly for sanity
    const expected = forge.hmac.create();
    expected.start('sha1', '');
    const expectedMac = expected.digest().bytes();
    assert.strictEqual(toHex(mac), forge.util.bytesToHex(expectedMac));
  });

  /** --------------------------------------------------------------
   *  6. Re‑using previous key and digest object by passing null
   * ------------------------------------------------------------ */
  it('should reuse previous key and digest when start(null, null) is called', function () {
    const ctx = hmac.create();
    // first round
    ctx.start('sha1', vectors.sha1.keyStr);
    ctx.update('first message');
    const firstMac = ctx.getMac();

    // second round – reuse key and md
    ctx.start(null, null);
    ctx.update('second message');
    const secondMac = ctx.getMac();

    // Verify that the two MACs are different (different messages) but both are valid
    assert.notStrictEqual(toHex(firstMac), toHex(secondMac));

    // Cross‑check with a fresh context using the same key
    const fresh = hmac.create();
    fresh.start('sha1', vectors.sha1.keyStr);
    fresh.update('second message');
    const freshMac = fresh.getMac();
    assert.strictEqual(toHex(secondMac), toHex(freshMac));
  });

  /** --------------------------------------------------------------
   *  7. Unknown hash algorithm should throw an informative error
   * ------------------------------------------------------------ */
  it('should throw when an unknown hash algorithm is supplied', function () {
    const ctx = hmac.create();
    assert.throws(() => {
      ctx.start('unknown-algo', 'key');
    }, /Unknown hash algorithm/);
  });

  /** --------------------------------------------------------------
   *  8. Using update/getMac before start should result in a TypeError
   * ------------------------------------------------------------ */
  it('should fail if update or getMac is called before start', function () {
    const ctx = hmac.create();
    assert.throws(() => {
      ctx.update('data');
    }, /_md is null|cannot read property/);
    assert.throws(() => {
      ctx.getMac();
    }, /_md is null|cannot read property/);
  });

  /** --------------------------------------------------------------
   *  9. Verify that the returned object has both getMac and digest aliases
   * ------------------------------------------------------------ */
  it('should expose both getMac and digest methods returning the same value', function () {
    const ctx = hmac.create();
    ctx.start('sha256', vectors.sha256.keyStr);
    ctx.update(vectors.sha256.data);
    const mac1 = ctx.getMac();
    // reset with same key to call digest again
    ctx.start(null, null);
    ctx.update(vectors.sha256.data);
    const mac2 = ctx.digest(); // alias
    assert.strictEqual(toHex(mac1), toHex(mac2));
  });

  /** --------------------------------------------------------------
   * 10. Verify MAC length matches the underlying hash output size
   * ------------------------------------------------------------ */
  it('should produce a MAC whose length equals the digest size', function () {
    const sha1Ctx = hmac.create();
    sha1Ctx.start('sha1', 'key');
    sha1Ctx.update('msg');
    const sha1Mac = sha1Ctx.getMac();
    assert.strictEqual(sha1Mac.length(), 20); // SHA‑1 = 160 bits = 20 bytes

    const sha256Ctx = hmac.create();
    sha256Ctx.start('sha256', 'key');
    sha256Ctx.update('msg');
    const sha256Mac = sha256Ctx.getMac();
    assert.strictEqual(sha256Mac.length(), 32); // SHA‑256 = 256 bits = 32 bytes
  });

});
