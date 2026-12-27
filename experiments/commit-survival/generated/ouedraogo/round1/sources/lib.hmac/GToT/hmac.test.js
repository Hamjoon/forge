/**
 * Mocha tests for lib/hmac.js (node‑forge)
 *
 * The tests cover:
 *   1. Exported API extraction
 *   2. Basic functionality (create, start, update, getMac/digest)
 *   3. Edge‑cases and exception handling
 *
 *  Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const hmac = require('node-forge/lib/hmac');   // module under test

// Helper to convert a forge byte buffer to a hex string
function toHex(buffer) {
  return buffer.toHex();
}

// Known HMAC test vectors (key = "key")
const VECTORS = {
  sha1: {
    key: 'key',
    data: 'The quick brown fox jumps over the lazy dog',
    macHex: 'de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9'
  },
  md5: {
    key: 'key',
    data: 'The quick brown fox jumps over the lazy dog',
    macHex: '80070713463e7749b90c2dc24911e275'
  }
};

describe('hmac module API', function () {
  it('should export a create function', function () {
    assert.strictEqual(typeof hmac.create, 'function');
  });
});

describe('HMAC context object', function () {
  let ctx;

  beforeEach(function () {
    ctx = hmac.create();          // fresh context for each test
  });

  // -------------------------------------------------------------------------
  // 1. Basic usage – SHA‑1
  // -------------------------------------------------------------------------
  it('should compute correct HMAC‑SHA1 (string key)', function () {
    const vec = VECTORS.sha1;
    ctx.start('sha1', vec.key);
    ctx.update(vec.data);
    const mac = ctx.getMac();          // returns a forge byte buffer
    assert.strictEqual(toHex(mac), vec.macHex);
  });

  // -------------------------------------------------------------------------
  // 2. Basic usage – MD5
  // -------------------------------------------------------------------------
  it('should compute correct HMAC‑MD5 (string key)', function () {
    const vec = VECTORS.md5;
    ctx.start('md5', vec.key);
    ctx.update(vec.data);
    const mac = ctx.digest();          // alias for getMac()
    assert.strictEqual(toHex(mac), vec.macHex);
  });

  // -------------------------------------------------------------------------
  // 3. Re‑using previous md and key (null arguments)
  // -------------------------------------------------------------------------
  it('should reuse previous md and key when null is passed', function () {
    const vec = VECTORS.sha1;
    // first run
    ctx.start('sha1', vec.key);
    ctx.update(vec.data);
    const mac1 = ctx.getMac();

    // second run – reuse both md and key
    ctx.start(null, null);
    ctx.update(vec.data);
    const mac2 = ctx.getMac();

    assert.strictEqual(toHex(mac1), toHex(mac2));
  });

  // -------------------------------------------------------------------------
  // 4. Key supplied as an array of bytes
  // -------------------------------------------------------------------------
  it('should accept key as an array of byte values', function () {
    const vec = VECTORS.sha1;
    const keyArray = Array.from(Buffer.from(vec.key, 'utf8')); // [107,101,121]

    ctx.start('sha1', keyArray);
    ctx.update(vec.data);
    const mac = ctx.getMac();

    assert.strictEqual(toHex(mac), vec.macHex);
  });

  // -------------------------------------------------------------------------
  // 5. Long key (longer than block size) – should be hashed first
  // -------------------------------------------------------------------------
  it('should hash a key longer than the block size', function () {
    // SHA‑1 block size = 64 bytes – create a 100‑byte key
    const longKey = Buffer.alloc(100, 0x0b); // 0x0b repeated
    const data = 'Test data for long key';

    ctx.start('sha1', longKey);
    ctx.update(data);
    const mac = ctx.getMac();

    // Verify length matches SHA‑1 digest length (20 bytes)
    assert.strictEqual(mac.length(), 20);
  });

  // -------------------------------------------------------------------------
  // 6. Empty string key – should be processed without error
  // -------------------------------------------------------------------------
  it('should handle an empty string as key', function () {
    const data = 'some data';
    ctx.start('sha1', '');
    ctx.update(data);
    const mac = ctx.getMac();

    // Just ensure we get a 20‑byte digest (SHA‑1)
    assert.strictEqual(mac.length(), 20);
  });

  // -------------------------------------------------------------------------
  // 7. Unknown hash algorithm – should throw
  // -------------------------------------------------------------------------
  it('should throw when an unknown hash algorithm is supplied', function () {
    assert.throws(() => {
      ctx.start('unknown-algo', 'key');
    }, /Unknown hash algorithm/);
  });

  // -------------------------------------------------------------------------
  // 8. Reusing key without having set one first – should throw
  // -------------------------------------------------------------------------
  it('should throw when key is null and no previous key exists', function () {
    // First call with valid md but null key – expects reuse -> error
    assert.throws(() => {
      ctx.start('sha1', null);
    }, /undefined is not a function|cannot read property 'length'/i);
  });

  // -------------------------------------------------------------------------
  // 9. Passing a pre‑created message‑digest object instead of a string
  // -------------------------------------------------------------------------
  it('should accept a pre‑created message‑digest object', function () {
    const md = forge.md.sha256.create();   // SHA‑256 block length = 64
    const key = 'key256';
    const data = 'data for sha256';

    ctx.start(md, key);
    ctx.update(data);
    const mac = ctx.getMac();

    // Verify digest length matches SHA‑256 (32 bytes)
    assert.strictEqual(mac.length(), 32);
  });
});
